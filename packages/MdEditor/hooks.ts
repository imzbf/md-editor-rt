import { deepClone, deepMerge } from '@vavt/util';
import {
  ForwardedRef,
  MutableRefObject,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useState
} from 'react';
import { prefix, codeCss, staticTextDefault, globalConfig, defaultProps } from './config';
import { ContentExposeParam } from './layouts/Content/type';
import { CDN_IDS } from './static';
import {
  CHANGE_CATALOG_VISIBLE,
  CHANGE_FULL_SCREEN,
  ON_SAVE,
  PAGE_FULL_SCREEN_CHANGED,
  FULL_SCREEN_CHANGED,
  PREVIEW_CHANGED,
  HTML_PREVIEW_CHANGED,
  CATALOG_VISIBLE_CHANGED,
  GET_SAVE_RENDERER,
  ERROR_CATCHER,
  RERENDER,
  EVENT_LISTENER,
  PREVIEW_ONLY_CHANGED
} from './static/event-name';
import {
  EditorProps,
  InnerError,
  SettingType,
  StaticProps,
  Themes,
  ExposeParam,
  UpdateSetting,
  FocusOption,
  MdPreviewProps,
  StaticTextDefaultValue
} from './type';
import { appendHandler, lockBodyScroll } from './utils/dom';
import bus from './utils/event-bus';
import { preloadFullscreen, registerFullscreen } from './utils/fullscreen';
import { emitReplace } from './utils/replace';

// 客户端在组件提交时注册保存监听，服务端无需订阅。
const useClientLayoutEffect =
  typeof document === 'undefined' ? useEffect : useLayoutEffect;

/**
 * 键盘监听
 *
 * @param props
 * @param staticProps
 */
export const useOnSave = (props: EditorProps, staticProps: StaticProps) => {
  const { value, modelValue, onSave } = props;
  const { editorId } = staticProps;

  useClientLayoutEffect(() => {
    const callback = () => {
      if (!onSave) return;

      // 与 Editor 的 value 默认值保持一致，显式传入的空字符串也是有效快照。
      // 不等待防抖后的预览事件，否则连续保存可能拿到后一份 Markdown 的 HTML。
      const markdown = value ?? modelValue ?? '';
      const htmlPromise = new Promise<string>((resolve, reject) => {
        const request: { render?: (source: string) => string } = {};
        bus.emit(editorId, GET_SAVE_RENDERER, (render: (source: string) => string) => {
          request.render = render;
        });

        if (!request.render) {
          reject(new Error('Save renderer is unavailable.'));
          return;
        }

        resolve(request.render(markdown));
      });

      onSave(markdown, htmlPromise);
    };

    bus.on(editorId, {
      name: ON_SAVE,
      callback
    });

    return () => {
      bus.remove(editorId, ON_SAVE, callback);
    };
  }, [editorId, modelValue, onSave, value]);
};

/**
 * 插入编辑器支持的扩展外链
 *
 * @param staticProps
 */
export const useExpansion = (staticProps: StaticProps) => {
  const { noPrettier, noUploadImg } = staticProps;

  useEffect(() => {
    const { editorExtensions, editorExtensionsAttrs } = globalConfig;

    // 判断是否需要插入prettier标签
    const noPrettierScript = noPrettier || !!editorExtensions.prettier!.prettierInstance;

    // 判断是否需要插入prettier markdown扩展标签
    const noParserMarkdownScript =
      noPrettier || !!editorExtensions.prettier!.parserMarkdownInstance;

    // 判断是否需要插入裁剪图片标签
    const noCropperScript = noUploadImg || !!editorExtensions.cropper!.instance;

    if (!noCropperScript) {
      // 裁剪图片
      const { js = {}, css = {} } = editorExtensionsAttrs.cropper || {};

      appendHandler('link', {
        ...css,
        rel: 'stylesheet',
        href: editorExtensions.cropper!.css,
        id: CDN_IDS.croppercss
      });
      appendHandler('script', {
        ...js,
        src: editorExtensions.cropper!.js,
        id: CDN_IDS.cropperjs
      });
    }

    // prettier
    if (!noPrettierScript) {
      const { standaloneJs = {} } = editorExtensionsAttrs.prettier || {};

      appendHandler('script', {
        ...standaloneJs,
        src: editorExtensions.prettier!.standaloneJs,
        id: CDN_IDS.prettier
      });
    }

    if (!noParserMarkdownScript) {
      const { parserMarkdownJs = {} } = editorExtensionsAttrs.prettier || {};

      appendHandler('script', {
        ...parserMarkdownJs,
        src: editorExtensions.prettier!.parserMarkdownJs,
        id: CDN_IDS.prettierMD
      });
    }
  }, [noPrettier, noUploadImg]);
};

export const useExpansionPreview = () => {};

/**
 *  错误监听
 *
 * @param editorId
 * @param onError
 */
export const useErrorCatcher = (editorId: string, onError: (err: InnerError) => void) => {
  useEffect(() => {
    bus.on(editorId, {
      name: ERROR_CATCHER,
      callback: onError
    });

    return () => {
      bus.remove(editorId, ERROR_CATCHER, onError);
    };
  }, [editorId, onError]);
};

/**
 * 内部目录状态
 *
 * @param props
 * @param staticProps
 * @returns
 */
export const useCatalog = (_props: EditorProps, staticProps: StaticProps) => {
  const { editorId } = staticProps;

  const [catalogShow, setCatalogShow] = useState(false);

  useEffect(() => {
    const callback = (v: boolean | undefined) => {
      if (v === undefined) {
        setCatalogShow((_catalogShow) => !_catalogShow);
      } else {
        setCatalogShow(v);
      }
    };
    bus.on(editorId, {
      name: CHANGE_CATALOG_VISIBLE,
      callback
    });

    return () => {
      bus.remove(editorId, CHANGE_CATALOG_VISIBLE, callback);
    };
  }, [editorId]);

  return catalogShow;
};

export const useMdPreviewConfig = (props: MdPreviewProps) => {
  const {
    theme = defaultProps.theme,
    previewTheme = defaultProps.previewTheme,
    codeTheme = defaultProps.codeTheme,
    language = defaultProps.language,
    codeStyleReverse = defaultProps.codeStyleReverse,
    codeStyleReverseList = defaultProps.codeStyleReverseList
  } = props;

  const highlight = useMemo(() => {
    const hljsUrls = globalConfig.editorExtensions.highlight;
    const hljsAttrs = globalConfig.editorExtensionsAttrs.highlight;

    // 链接
    const { js: jsUrl } = hljsUrls!;
    const cssList = {
      ...codeCss,
      ...hljsUrls!.css
    };

    // 属性
    const { js: jsAttrs, css: cssAttrs = {} } = hljsAttrs || {};

    const _theme =
      codeStyleReverse && codeStyleReverseList.includes(previewTheme)
        ? 'dark'
        : (theme as Themes);

    // 找到对应代码主题的链接和属性
    const codeCssHref = cssList[codeTheme]
      ? cssList[codeTheme][_theme]
      : codeCss.atom[_theme];
    const codeCssAttrs =
      cssList[codeTheme] && cssAttrs[codeTheme]
        ? cssAttrs[codeTheme][_theme]
        : cssAttrs['atom']
          ? cssAttrs['atom'][_theme]
          : {};

    return {
      js: {
        src: jsUrl,
        ...jsAttrs
      },
      css: {
        href: codeCssHref,
        ...codeCssAttrs
      }
    };
  }, [codeStyleReverse, codeStyleReverseList, previewTheme, theme, codeTheme]);

  // 缓存语言设置
  const usedLanguageText = useMemo<StaticTextDefaultValue>(() => {
    const allText: { [key: string]: StaticTextDefaultValue } = {
      ...staticTextDefault,
      ...globalConfig.editorConfig.languageUserDefined
    };

    // 与 Vue 端一致，部分语言文案继承英文默认值；复制后合并，避免修改共享默认配置。
    return deepMerge(deepClone(staticTextDefault['en-US']), allText[language] || {});
  }, [language]);

  return [highlight, usedLanguageText] as const;
};

/**
 * 收集整理公共配置
 * highlight及language重构
 * [SettingType, (k: keyof typeof setting) => void] => {}
 * @param props
 * @returns
 */
export const useConfig = (props: EditorProps): [any, any, SettingType, UpdateSetting] => {
  const {
    preview = defaultProps.preview,
    htmlPreview = defaultProps.htmlPreview,
    pageFullscreen = defaultProps.pageFullscreen
  } = props;

  const [highlight, usedLanguageText] = useMdPreviewConfig(props);

  const [setting, setSetting] = useState<SettingType & { previewOnlyFallback: boolean }>({
    pageFullscreen,
    fullscreen: false,
    preview: preview,
    htmlPreview: preview ? false : htmlPreview,
    previewOnly: false,
    previewOnlyFallback: false
  });

  const updateSetting = useCallback<UpdateSetting>((k, v) => {
    setSetting((_setting) => {
      const realValue = v === undefined ? !_setting[k] : v;

      const nextSetting = {
        ..._setting
      };

      switch (k) {
        case 'preview': {
          // 关闭未展示的预览时，不影响另一个预览
          if (realValue || _setting.preview) {
            nextSetting.htmlPreview = false;
            nextSetting.previewOnly = false;
          }

          break;
        }

        case 'htmlPreview': {
          if (realValue || _setting.htmlPreview) {
            nextSetting.preview = false;
            nextSetting.previewOnly = false;
          }

          break;
        }

        case 'previewOnly': {
          if (realValue === _setting.previewOnly) return _setting;

          if (realValue) {
            // 仅预览模式临时开启的预览，在退出时才需要还原。
            nextSetting.previewOnlyFallback =
              !nextSetting.preview && !nextSetting.htmlPreview;
            if (nextSetting.previewOnlyFallback) {
              nextSetting.preview = true;
            }
          } else if (nextSetting.previewOnlyFallback) {
            nextSetting.preview = false;
          }

          break;
        }
      }

      nextSetting[k] = realValue;

      return nextSetting;
    });
  }, []);

  const fullscreen = setting.pageFullscreen || setting.fullscreen;
  useClientLayoutEffect(() => {
    if (fullscreen) return lockBodyScroll();
  }, [fullscreen]);

  return [highlight, usedLanguageText, setting, updateSetting];
};

export const useFullscreen = (
  props: EditorProps,
  editorId: string,
  updateSetting: UpdateSetting
) => {
  useClientLayoutEffect(
    () => registerFullscreen(editorId, updateSetting),
    [editorId, updateSetting]
  );

  const {
    toolbars = defaultProps.toolbars,
    toolbarsExclude = defaultProps.toolbarsExclude,
    floatingToolbars = defaultProps.floatingToolbars
  } = props;
  const hasTool =
    (toolbars.includes('fullscreen') && !toolbarsExclude.includes('fullscreen')) ||
    floatingToolbars.includes('fullscreen');
  useEffect(() => {
    if (hasTool) preloadFullscreen();
  }, [hasTool]);
};

/**
 * 向外暴露属性
 *
 * @param editorRef 绑定的ref
 * @param staticProps 静态属性
 * @param catalogVisible 目录显示状态
 * @param setting 内部状态集合
 * @param updateSetting 更新内部集合
 */
export const useExpose = (
  editorRef: ForwardedRef<unknown>,
  staticProps: StaticProps,
  catalogVisible: boolean,
  setting: SettingType,
  updateSetting: UpdateSetting,
  codeRef: MutableRefObject<ContentExposeParam | undefined>
) => {
  const { editorId } = staticProps;

  useEffect(() => {
    bus.emit(editorId, PAGE_FULL_SCREEN_CHANGED, setting.pageFullscreen);
  }, [editorId, setting.pageFullscreen]);

  useEffect(() => {
    bus.emit(editorId, FULL_SCREEN_CHANGED, setting.fullscreen);
  }, [editorId, setting.fullscreen]);

  useEffect(() => {
    bus.emit(editorId, PREVIEW_CHANGED, setting.preview);
  }, [editorId, setting.preview]);

  useEffect(() => {
    bus.emit(editorId, PREVIEW_ONLY_CHANGED, setting.previewOnly);
  }, [editorId, setting.previewOnly]);

  useEffect(() => {
    bus.emit(editorId, HTML_PREVIEW_CHANGED, setting.htmlPreview);
  }, [editorId, setting.htmlPreview]);

  useEffect(() => {
    bus.emit(editorId, CATALOG_VISIBLE_CHANGED, catalogVisible);
  }, [catalogVisible, editorId]);

  useImperativeHandle(editorRef, () => {
    const exposeParam: ExposeParam = {
      on(eventName, callBack) {
        switch (eventName) {
          case 'pageFullscreen': {
            bus.on(editorId, {
              name: PAGE_FULL_SCREEN_CHANGED,
              callback(status: boolean) {
                callBack(status);
              }
            });

            break;
          }
          case 'fullscreen': {
            bus.on(editorId, {
              name: FULL_SCREEN_CHANGED,
              callback(status: boolean) {
                callBack(status);
              }
            });

            break;
          }

          case 'preview': {
            bus.on(editorId, {
              name: PREVIEW_CHANGED,
              callback(status: boolean) {
                callBack(status);
              }
            });

            break;
          }

          case 'previewOnly': {
            bus.on(editorId, {
              name: PREVIEW_ONLY_CHANGED,
              callback(status: boolean) {
                callBack(status);
              }
            });

            break;
          }

          case 'htmlPreview': {
            bus.on(editorId, {
              name: HTML_PREVIEW_CHANGED,
              callback(status: boolean) {
                callBack(status);
              }
            });

            break;
          }

          case 'catalog': {
            bus.on(editorId, {
              name: CATALOG_VISIBLE_CHANGED,
              callback(status: boolean) {
                callBack(status);
              }
            });

            break;
          }

          default: {
            //
          }
        }
      },
      togglePageFullscreen(status) {
        updateSetting('pageFullscreen', status);
      },
      toggleFullscreen(status) {
        bus.emit(editorId, CHANGE_FULL_SCREEN, status);
      },
      togglePreview(status) {
        updateSetting('preview', status);
      },
      togglePreviewOnly(status) {
        updateSetting('previewOnly', status);
      },
      toggleHtmlPreview(status) {
        updateSetting('htmlPreview', status);
      },
      toggleCatalog(status) {
        bus.emit(editorId, CHANGE_CATALOG_VISIBLE, status);
      },
      triggerSave() {
        bus.emit(editorId, ON_SAVE);
      },
      insert(generate) {
        emitReplace(editorId, {
          direct: 'universal',
          params: { generate },
          source: 'programmatic'
        });
      },
      focus(options: FocusOption) {
        codeRef.current?.focus(options);
      },
      rerender() {
        bus.emit(editorId, RERENDER);
      },
      getSelectedText() {
        return codeRef.current?.getSelectedText();
      },
      resetHistory() {
        codeRef.current?.resetHistory();
      },
      domEventHandlers(handlers) {
        bus.emit(editorId, EVENT_LISTENER, handlers);
      },
      execCommand(direct) {
        emitReplace(editorId, { direct, source: 'programmatic' });
      },
      getEditorView() {
        return codeRef.current?.getEditorView();
      }
    };

    return exposeParam;
  }, [codeRef, editorId, updateSetting]);
};

export const useEditorId = (props: MdPreviewProps) => {
  const defaultId = useId();
  return props.id || props.editorId || prefix + '-' + defaultId.replaceAll(':', '');
};
