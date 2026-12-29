import { randomId } from '@vavt/util';
import mdit from 'markdown-it';
import ImageFiguresPlugin from 'markdown-it-image-figures';
import SubPlugin from 'markdown-it-sub';
import SupPlugin from 'markdown-it-sup';
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import useEcharts from './useEcharts';
import useHighlight from './useHighlight';
import useKatex from './useKatex';
import useMermaid from './useMermaid';

import AdmonitionPlugin from '../markdownIt/admonition';
import CodePlugin from '../markdownIt/code';
import EchartsPlugin from '../markdownIt/echarts';
import HeadingPlugin from '../markdownIt/heading';
import KatexPlugin from '../markdownIt/katex';
import MermaidPlugin from '../markdownIt/mermaid';
import TaskListPlugin from '../markdownIt/task';
import { ContentPreviewProps } from '../props';
import { globalConfig, prefix } from '~/config';
import { EditorContext } from '~/context';
import {
  GET_SAVE_RENDERER,
  CATALOG_CHANGED,
  PUSH_CATALOG,
  RERENDER
} from '~/static/event-name';
import { HeadList, MarkdownItConfigPlugin, Themes } from '~/type';
import { generateCodeBlock, prepareCustomCodeHighlight } from '~/utils';
import { zoomMermaid, copyMermaid } from '~/utils/dom';
import bus from '~/utils/event-bus';
import { parseCodeBlockInfo } from '~/utils/md-it';

// 组件提交后即可处理保存，服务端无需订阅或执行保存事件。
const useClientLayoutEffect =
  typeof document === 'undefined' ? useEffect : useLayoutEffect;

const initLineNumber = (md: mdit) => {
  md.core.ruler.push('init-line-number', (state) => {
    state.tokens.forEach((token) => {
      if (token.map) {
        // 使用官方属性 API 覆盖同名值，避免扩展提前声明 data-line 时产生重复属性。
        token.attrSet('data-line', token.map[0].toString());
      }
    });
    return true;
  });
};

const useMarkdownIt = (props: ContentPreviewProps, previewOnly: boolean) => {
  const {
    modelValue,
    sanitize,
    mdHeadingId,
    codeFoldable,
    autoFoldThreshold,
    noKatex,
    noMermaid,
    noHighlight,
    onHtmlChanged,
    onGetCatalog
  } = props;
  const { editorConfig, markdownItConfig, markdownItPlugins, editorExtensions } =
    globalConfig;
  //
  const {
    editorId,
    language,
    showCodeRowNumber,
    theme,
    usedLanguageText,
    customIcon,
    rootRef,
    setting
  } = useContext(EditorContext);

  const headsRef = useRef<HeadList[]>([]);

  const themeRef = useRef<Themes>(theme);
  useClientLayoutEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  const usedLanguageTextRef = useRef(usedLanguageText);
  useClientLayoutEffect(() => {
    usedLanguageTextRef.current = usedLanguageText;
  }, [usedLanguageText]);

  const customIconRef = useRef(customIcon);
  useClientLayoutEffect(() => {
    customIconRef.current = customIcon;
  }, [customIcon]);

  const { hljsRef, hljsInited } = useHighlight(props);
  const { katexRef, katexInited } = useKatex(props);
  const { reRender, reRenderRef, replaceMermaid, invalidateMermaid, getCachedMermaid } =
    useMermaid(props);
  const { reRenderEcharts, replaceEcharts } = useEcharts(props);

  const [md] = useState(() => {
    const md_ = mdit({
      // 关闭源文本中的原生 HTML 解析，插件生成的 HTML 不受影响。
      html: false,
      breaks: true,
      linkify: true
    });

    markdownItConfig(md_, {
      editorId
    });

    const plugins: MarkdownItConfigPlugin[] = [
      {
        type: 'image',
        plugin: ImageFiguresPlugin,
        options: { figcaption: true, classes: 'md-zoom' }
      },
      {
        type: 'admonition',
        plugin: AdmonitionPlugin,
        options: {}
      },
      {
        type: 'taskList',
        plugin: TaskListPlugin,
        options: {}
      },
      {
        type: 'heading',
        plugin: HeadingPlugin,
        options: { mdHeadingId, headsRef }
      },
      {
        type: 'code',
        plugin: CodePlugin,
        options: {
          editorId,
          usedLanguageTextRef,
          // showCodeRowNumber,
          codeFoldable,
          autoFoldThreshold,
          customIconRef
        }
      },
      {
        type: 'sub',
        plugin: SubPlugin,
        options: {}
      },
      {
        type: 'sup',
        plugin: SupPlugin,
        options: {}
      }
    ];

    if (!noKatex) {
      plugins.push({
        type: 'katex',
        plugin: KatexPlugin,
        options: { katexRef }
      });
    }

    if (!noMermaid) {
      plugins.push({
        type: 'mermaid',
        plugin: MermaidPlugin,
        options: { themeRef, revision: reRenderRef, getCached: getCachedMermaid }
      });
    }

    if (!props.noEcharts) {
      plugins.push({
        type: 'echarts',
        plugin: EchartsPlugin,
        options: { themeRef }
      });
    }

    markdownItPlugins(plugins, {
      editorId
    }).forEach((item) => {
      md_.use(item.plugin, item.options);
    });

    const userDefHighlight = md_.options.highlight;

    md_.set({
      highlight: (str, language, attrs) => {
        const codeInfo = parseCodeBlockInfo(language, attrs);
        const {
          attrs: codeAttrs,
          language: codeLanguage,
          lineHighlightRanges
        } = codeInfo;
        let codeHtml = '';

        if (userDefHighlight) {
          const result = userDefHighlight(str, codeLanguage, codeAttrs);
          if (result) {
            const customCodeHighlight = prepareCustomCodeHighlight(result, str, {
              lineHighlightRanges,
              showLineNumber: showCodeRowNumber
            });
            if (customCodeHighlight.shouldReturnDirectly) {
              return customCodeHighlight.html;
            }

            codeHtml = customCodeHighlight.html;
          }
        }

        if (!codeHtml) {
          // 不高亮或者没有实例，返回默认
          if (!noHighlight && hljsRef.current) {
            const hljsLang = hljsRef.current.getLanguage(codeLanguage);
            if (hljsLang) {
              codeHtml = hljsRef.current.highlight(str, {
                language: codeLanguage,
                ignoreIllegals: true
              }).value;
            } else if (!codeLanguage) {
              codeHtml = hljsRef.current.highlightAuto(str).value;
            } else {
              // 显式声明但未注册的语言按纯文本展示，避免自动探测遍历所有语法阻塞预览。
              codeHtml = md_.utils.escapeHtml(str);
            }
          } else {
            codeHtml = md_.utils.escapeHtml(str);
          }
        }

        const escapedLanguage = md_.utils.escapeHtml(codeLanguage);

        let codeSpan = `<span class="${prefix}-code-block">${codeHtml.replace(/^\n+|\n+$/g, '')}</span>`;

        if (showCodeRowNumber || lineHighlightRanges.length) {
          codeSpan = generateCodeBlock(codeHtml, str, {
            lineHighlightRanges,
            showLineNumber: showCodeRowNumber
          });
        }

        return `<pre><code class="language-${escapedLanguage}" language="${escapedLanguage}">${codeSpan}</code></pre>`;
      }
    });

    // if (!previewOnly) {
    initLineNumber(md_);
    // }

    return md_;
  });

  // 文章节点的key
  const [key, setKey] = useState(`_article-key_${randomId()}`);

  const renderMarkdown = useCallback(
    (source: string) => {
      // 严格模式下 useState 也会执行两次，每次编译都要重新生成标题。
      headsRef.current = [];
      return sanitize(md.render(source, { srcLines: source.split('\n') }));
    },
    [md, sanitize]
  );

  const [{ html, renderedSource }, setPreview] = useState(() => ({
    html: renderMarkdown(modelValue),
    renderedSource: modelValue
  }));

  // 保存独立编译快照，不修改当前展示的 HTML 或目录。
  const renderForSave = useCallback(
    (source: string) => {
      const previewHeads = headsRef.current;
      try {
        return renderMarkdown(source);
      } finally {
        headsRef.current = previewHeads;
      }
    },
    [renderMarkdown]
  );

  useClientLayoutEffect(() => {
    const callback = (receive: (render: typeof renderForSave) => void) => {
      receive(renderForSave);
    };
    bus.on(editorId, { name: GET_SAVE_RENDERER, callback });
    return () => {
      bus.remove(editorId, GET_SAVE_RENDERER, callback);
    };
  }, [editorId, renderForSave]);

  const needReRender = useMemo(() => {
    return (noHighlight || hljsInited) && (noKatex || katexInited);

    // return (noKatex || katexRef.value) && (noHighlight || hljsRef.value);
  }, [hljsInited, katexInited, noHighlight, noKatex]);

  // 开始已经render一次了，如果提供了实例，那么也正确生成了内容
  // 如果没有提过实例，那么相对来讲第一次useEffect执行一定会快于script的onload
  // 所以忽略多余的一次render
  const ignoreFirstRender = useRef(true);

  const markHtml = useCallback(() => {
    setPreview({ html: renderMarkdown(modelValue), renderedSource: modelValue });
  }, [modelValue, renderMarkdown]);

  // mermaid相关操作统一处理
  const handleMermaidActions = useCallback(() => {
    let clearZoomMermaidEvents = () => {};
    let clearCopyMermaidEvents = () => {};

    const mermaidEles = rootRef!.current?.querySelectorAll<HTMLElement>(
      `#${editorId} p.${prefix}-mermaid:not([data-closed=false])`
    );
    clearCopyMermaidEvents = copyMermaid(mermaidEles, {
      customIcon: customIconRef.current
    });
    if (editorExtensions.mermaid?.enableZoom) {
      clearZoomMermaidEvents = zoomMermaid(mermaidEles, {
        customIcon: customIconRef.current
      });
    }

    return [clearZoomMermaidEvents, clearCopyMermaidEvents];
  }, [editorExtensions.mermaid?.enableZoom, editorId, rootRef]);

  useEffect(() => {
    onHtmlChanged?.(html);
    // 传递标题
    onGetCatalog?.(headsRef.current);
    // 生成目录
    bus.emit(editorId, CATALOG_CHANGED, headsRef.current);

    // 手动触发更新时，会更新key，key变化也同步执行上面的任务
  }, [editorId, html, key, onGetCatalog, onHtmlChanged]);

  useEffect(() => {
    if (setting.preview) {
      // 生成目录
      bus.emit(editorId, CATALOG_CHANGED, headsRef.current);
    }
  }, [editorId, setting.preview]);

  useEffect(() => {
    if (ignoreFirstRender.current) {
      ignoreFirstRender.current = false;
      return;
    }

    const timer = setTimeout(
      () => {
        markHtml();
      },
      previewOnly ? 0 : editorConfig.renderDelay
    );

    return () => {
      clearTimeout(timer);
    };
  }, [
    needReRender,
    theme,
    reRender,
    markHtml,
    language,
    previewOnly,
    editorConfig.renderDelay
  ]);

  useEffect(() => {
    if (!setting.preview) return;

    // 所有渲染与预览切换共用这一处绑定；失效 effect 的异步结果不得重新添加监听。
    let active = true;
    let clearZoomMermaidEvents = () => {};
    let clearCopyMermaidEvents = () => {};
    void replaceMermaid().then(() => {
      if (!active) return;
      [clearZoomMermaidEvents, clearCopyMermaidEvents] = handleMermaidActions();
    });

    void replaceEcharts();

    return () => {
      active = false;
      clearZoomMermaidEvents();
      clearCopyMermaidEvents();
    };
  }, [
    handleMermaidActions,
    html,
    key,
    reRender,
    replaceMermaid,
    reRenderEcharts,
    replaceEcharts,
    setting.preview
  ]);

  useEffect(() => {
    const callback = () => {
      bus.emit(editorId, CATALOG_CHANGED, headsRef.current);
    };
    // 添加目录主动触发接收监听
    bus.on(editorId, {
      name: PUSH_CATALOG,
      callback
    });

    return () => {
      bus.remove(editorId, PUSH_CATALOG, callback);
    };
  }, [editorId]);

  useEffect(() => {
    const callback = () => {
      // 强制更新节点
      invalidateMermaid();
      setKey(`_article-key_${randomId()}`);
      markHtml();
    };
    bus.on(editorId, {
      name: RERENDER,
      callback
    });
    return () => {
      bus.remove(editorId, RERENDER, callback);
    };
  }, [editorId, invalidateMermaid, markHtml]);

  return { html, key, renderedSource };
};

export default useMarkdownIt;
