import {
  cloneElement,
  ReactElement,
  useCallback,
  useContext,
  useEffect,
  useRef
} from 'react';

import ToolbarBold from './tools/Bold';
import ToolbarCatalog from './tools/Catalog';
import ToolbarCode from './tools/Code';
import ToolbarCodeRow from './tools/CodeRow';
import ToolbarFullscreen from './tools/Fullscreen';
import ToolbarGithub from './tools/Github';
import ToolbarHtmlPreview from './tools/HtmlPreview';
import ToolbarImage from './tools/Image';
import ToolbarImageDropdown from './tools/ImageDropdown';
import ToolbarItalic from './tools/Italic';
import ToolbarKatex from './tools/Katex';
import ToolbarLink from './tools/Link';
import ToolbarMermaid from './tools/Mermaid';
import ToolbarNext from './tools/Next';
import ToolbarOrderedList from './tools/OrderedList';
import ToolbarPageFullscreen from './tools/PageFullscreen';
import ToolbarPrettier from './tools/Prettier';
import ToolbarPreview from './tools/Preview';
import ToolbarPreviewOnly from './tools/PreviewOnly';
import ToolbarQuote from './tools/Quote';
import ToolbarRevoke from './tools/Revoke';
import ToolbarSave from './tools/Save';
import ToolbarStrikeThrough from './tools/StrikeThrough';
import ToolbarSub from './tools/Sub';
import ToolbarSup from './tools/Sup';
import ToolbarTable from './tools/Table';
import ToolbarTask from './tools/Task';
import ToolbarTitle from './tools/Title';
import ToolbarUnderline from './tools/Underline';
import ToolbarUnorderedList from './tools/UnorderedList';
import Divider from '~/components/Divider';
import { allToolbar, globalConfig } from '~/config';
import { EditorContext } from '~/context';
import { CDN_IDS } from '~/static';
import { CHANGE_FULL_SCREEN, ERROR_CATCHER } from '~/static/event-name';
import { ToolbarNames, InsertContentGenerator } from '~/type';
import { appendHandler } from '~/utils/dom';
import bus from '~/utils/event-bus';
import { emitReplace } from '~/utils/replace';

export const useSreenfull = () => {
  const { editorId, updateSetting } = useContext(EditorContext);
  const screenfull = useRef(globalConfig.editorExtensions.screenfull!.instance);
  // 是否组件内部全屏标识
  const screenfullMe = useRef(false);

  // 该处使用useCallback并不是为了减少子组件渲染次数
  // 而是screenfull获取到实例后要正确的初始化该方法
  const fullscreenHandler = useCallback(
    (status?: boolean) => {
      if (!screenfull.current) {
        bus.emit(editorId, ERROR_CATCHER, {
          name: 'fullscreen',
          message: 'fullscreen is undefined'
        });
        return;
      }

      if (screenfull.current.isEnabled) {
        const instance = screenfull.current;
        const targetStatus = status === undefined ? !instance.isFullscreen : status;

        if (targetStatus === instance.isFullscreen) return;

        if (targetStatus) {
          // 只由发起原生全屏的实例持有该状态；退出由实际 fullscreenchange 确认。
          if (screenfullMe.current) return;
          screenfullMe.current = true;
          Promise.resolve(instance.request()).catch((error) => {
            if (!instance.isFullscreen) screenfullMe.current = false;
            bus.emit(editorId, ERROR_CATCHER, {
              name: 'fullscreen',
              message: String(error)
            });
          });
        } else {
          Promise.resolve(instance.exit()).catch((error) => {
            bus.emit(editorId, ERROR_CATCHER, {
              name: 'fullscreen',
              message: String(error)
            });
          });
        }
      } else {
        console.error('browser does not support screenfull!');
      }
    },
    [editorId]
  );

  useEffect(() => {
    let active = true;
    const changedEvent = () => {
      if (!screenfullMe.current) return;
      const isFullscreen = Boolean(screenfull.current?.isFullscreen);
      updateSetting('fullscreen', isFullscreen);
      if (!isFullscreen) screenfullMe.current = false;
    };

    // 延后插入标签
    let timer = -1;

    // 非预览模式且未提供screenfull时请求cdn
    if (!screenfull.current) {
      const { editorExtensions, editorExtensionsAttrs } = globalConfig;

      timer = requestAnimationFrame(() => {
        appendHandler(
          'script',
          {
            ...editorExtensionsAttrs.screenfull?.js,
            src: editorExtensions.screenfull!.js,
            id: CDN_IDS.screenfull,
            onload() {
              // 组件可能在 CDN 加载完成前已经卸载。
              if (!active) return;
              // 复制实例
              screenfull.current = window.screenfull;
              // 注册事件
              if (screenfull.current && screenfull.current.isEnabled) {
                screenfull.current.on('change', changedEvent);
              }
            }
          },
          'screenfull'
        );
      });
    }

    // 提供了对象直接监听事件，未提供通过screenfullLoad触发
    if (screenfull.current && screenfull.current.isEnabled) {
      screenfull.current.on('change', changedEvent);
    }

    return () => {
      active = false;
      // 严格模式下，需要取消一次嵌入标签
      if (!screenfull.current) {
        cancelAnimationFrame(timer);
      }

      if (screenfull.current && screenfull.current.isEnabled) {
        screenfull.current.off('change', changedEvent);
      }
    };
  }, [updateSetting]);

  useEffect(() => {
    // 注册切换全屏监听
    bus.on(editorId, {
      name: CHANGE_FULL_SCREEN,
      callback: fullscreenHandler
    });

    return () => {
      bus.remove(editorId, CHANGE_FULL_SCREEN, fullscreenHandler);
    };
  }, [editorId, fullscreenHandler]);

  return { fullscreenHandler };
};

export const useBarRender = () => {
  const {
    editorId,
    theme,
    previewTheme,
    language,
    disabled,
    noUploadImg,
    noPrettier,
    codeTheme,
    showToolbarName,
    setting,
    defToolbars
  } = useContext(EditorContext);

  const barRender = useCallback(
    (barItem: ToolbarNames, keyHint?: string | number) => {
      if (allToolbar.includes(barItem)) {
        const dividerKey = `bar-divider-${keyHint ?? editorId}`;

        switch (barItem) {
          case '-': {
            return <Divider key={dividerKey} />;
          }
          case 'bold': {
            return <ToolbarBold key="bar-bold" />;
          }
          case 'underline': {
            return <ToolbarUnderline key="bar-unorderline" />;
          }
          case 'italic': {
            return <ToolbarItalic key="bar-italic" />;
          }
          case 'strikeThrough': {
            return <ToolbarStrikeThrough key="bar-strikeThrough" />;
          }
          case 'title': {
            return <ToolbarTitle key="bar-title" />;
          }
          case 'sub': {
            return <ToolbarSub key="bar-sub" />;
          }
          case 'sup': {
            return <ToolbarSup key="bar-sup" />;
          }
          case 'quote': {
            return <ToolbarQuote key="bar-quote" />;
          }
          case 'unorderedList': {
            return <ToolbarUnorderedList key="bar-unorderedList" />;
          }
          case 'orderedList': {
            return <ToolbarOrderedList key="bar-orderedList" />;
          }
          case 'task': {
            return <ToolbarTask key="bar-task" />;
          }
          case 'codeRow': {
            return <ToolbarCodeRow key="bar-codeRow" />;
          }
          case 'code': {
            return <ToolbarCode key="bar-code" />;
          }
          case 'link': {
            return <ToolbarLink key="bar-link" />;
          }
          case 'image': {
            return noUploadImg ? (
              <ToolbarImage key="bar-image" />
            ) : (
              <ToolbarImageDropdown key="bar-imageDropdown" />
            );
          }
          case 'table': {
            return <ToolbarTable key="bar-table" />;
          }
          case 'revoke': {
            return <ToolbarRevoke key="bar-revoke" />;
          }
          case 'next': {
            return <ToolbarNext key="bar-next" />;
          }
          case 'save': {
            return <ToolbarSave key="bar-save" />;
          }
          case 'prettier': {
            return !noPrettier && <ToolbarPrettier key="bar-prettier" />;
          }
          case 'pageFullscreen': {
            return (
              !setting.fullscreen && <ToolbarPageFullscreen key="bar-pageFullscreen" />
            );
          }
          case 'fullscreen': {
            return <ToolbarFullscreen key="bar-fullscreen" />;
          }
          case 'catalog': {
            return <ToolbarCatalog key="bar-catalog" />;
          }
          case 'preview': {
            return <ToolbarPreview key="bar-preview" />;
          }
          case 'previewOnly': {
            return <ToolbarPreviewOnly key="bar-previewOnly" />;
          }
          case 'htmlPreview': {
            return <ToolbarHtmlPreview key="bar-htmlPreview" />;
          }
          case 'github': {
            return <ToolbarGithub key="bar-github" />;
          }
          case 'mermaid': {
            return <ToolbarMermaid key="bar-mermaid" />;
          }
          case 'katex': {
            return <ToolbarKatex key="bar-katex" />;
          }
          default: {
            return null;
          }
        }
      }

      if (defToolbars) {
        const defItem = defToolbars[barItem as number] as ReactElement<
          any,
          React.FunctionComponent<any>
        >;

        if (defItem) {
          return cloneElement<any>(defItem, {
            theme: defItem.props?.theme || theme,
            codeTheme: defItem.props?.codeTheme || codeTheme,
            previewTheme: defItem.props?.previewTheme || previewTheme,
            language: defItem.props?.language || language,
            // `disabled` 是自定义工具栏的公开属性，只绑定真正的 disabled 状态；
            // 只读下的正文写入由统一替换入口拦截。
            disabled: defItem.props?.disabled || disabled,
            showToolbarName: defItem.props?.showToolbarName || showToolbarName,
            insert(generate: InsertContentGenerator) {
              emitReplace(editorId, { direct: 'universal', params: { generate } });
            }
          });
        }
      }

      return null;
    },
    [
      codeTheme,
      defToolbars,
      disabled,
      editorId,
      language,
      noPrettier,
      noUploadImg,
      previewTheme,
      setting.fullscreen,
      showToolbarName,
      theme
    ]
  );

  return { barRender };
};
