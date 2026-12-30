import {
  indentWithTab,
  defaultKeymap,
  history,
  historyKeymap,
  undo,
  redo
} from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { languages } from '@codemirror/language-data';
import { Compartment, Extension } from '@codemirror/state';
import { EditorView, keymap, drawSelection } from '@codemirror/view';
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import CodeMirrorUt from '../codemirror';
import usePasteUpload from './usePasteUpload';
import { useToolbarEffect } from './useToolbarEffect';
import { createAutocompletion } from '../codemirror/autocompletion';
import { createCommands } from '../codemirror/commands';
import { createFloatingToolbar } from '../codemirror/floatingToolbar';
import { createEditorInput, resetInputHistory } from '../codemirror/input';
import { createTaskTracker } from '../codemirror/task';
import { TextShortenerOptions, createTextShortener } from '../codemirror/textShortener';
import { oneLight } from '../codemirror/themeLight';
import { oneDark } from '../codemirror/themeOneDark';
import { ContentProps } from '../props';
import { globalConfig } from '~/config';
import { EditorContext } from '~/context';
import {
  CTRL_SHIFT_Z,
  CTRL_Z,
  ERROR_CATCHER,
  REPLACE,
  EVENT_LISTENER,
  SEND_EDITOR_VIEW,
  GET_EDITOR_VIEW
} from '~/static/event-name';
import { CodeMirrorExtension, DOMEventHandlers, Themes } from '~/type';
import { directive2flag } from '~/utils/content-help';
import bus from '~/utils/event-bus';
import { imagePasteTracker } from '~/utils/pasted-images';
import type { ReplacePayload } from '~/utils/replace';
// import useAttach from './useAttach';
// 禁用掉>=6.28.0的实验性功能
(EditorView as any).EDIT_CONTEXT = false;

const useClientLayoutEffect =
  typeof document === 'undefined' ? useEffect : useLayoutEffect;

const getSourceExtension = (item: CodeMirrorExtension) => {
  return item.extension instanceof Function
    ? item.extension(item.options)
    : item.extension;
};

const produceExtension = (item: CodeMirrorExtension): Extension => {
  const extension = getSourceExtension(item);
  return item.compartment ? item.compartment.of(extension) : extension;
};
/**
 * 文本编辑区组件
 *
 * @param props
 * @returns
 */
const useCodeMirror = (props: ContentProps) => {
  const contextValue = useContext(EditorContext);
  const { tabWidth, editorId, theme, noPrettier, disabled, floatingToolbars } =
    contextValue;

  const inputWrapperRef = useRef<HTMLDivElement>(null);
  const codeMirrorUt = useRef<CodeMirrorUt>(null);
  // 限制与内容可能在同一次渲染更新，事件监听始终使用新的配置。
  const inputProps = useRef(props);
  useClientLayoutEffect(() => {
    inputProps.current = props;
  }, [props]);
  const getMaxLength = useCallback(() => inputProps.current.maxLength, []);
  // 第一次延迟设置codemirror属性
  const noSet = useRef(true);

  const [comp] = useState(() => {
    return {
      theme: new Compartment(),
      autocompletion: new Compartment(),
      domEvent: new Compartment(),
      history: new Compartment(),
      floatingToolbar: new Compartment()
    };
  });

  const [mdEditorCommands] = useState(() => createCommands(editorId, { noPrettier }));

  // 搜集默认快捷键列表，通过方法返回，防止默认列表被篡改
  const getDefaultKeymaps = useCallback(
    () => [...mdEditorCommands, ...defaultKeymap, ...historyKeymap, indentWithTab],
    [mdEditorCommands]
  );

  // 粘贴上传
  const pasteHandler = usePasteUpload(props, codeMirrorUt);

  const [domEventHandlersUserDefined, setDEHUD] = useState<DOMEventHandlers>({});

  const domEventHandlers = useMemo<DOMEventHandlers>(() => {
    const basicHandlers: DOMEventHandlers = {
      paste: pasteHandler,
      blur: props.onBlur,
      focus: props.onFocus,
      drop: props.onDrop,
      input: (e) => {
        if (props.onInput) {
          props.onInput(e);
        }
      }
    };

    const nextDomEventHandlers: DOMEventHandlers = {
      ...basicHandlers
    };

    const defaultEventNames = Object.keys(basicHandlers);

    for (const eventName in domEventHandlersUserDefined) {
      const en = eventName as keyof HTMLElementEventMap;

      if (defaultEventNames.includes(en)) {
        nextDomEventHandlers[en] = (e, v) => {
          (domEventHandlersUserDefined[en] as (event: Event, view: EditorView) => void)(
            e,
            v
          );
          // 如果用户自行监听的事件调用了preventDefault，则不再执行内部的方法
          if (!e.defaultPrevented) {
            (basicHandlers[en] as (event: Event, view: EditorView) => void)(e, v);
          }
        };
      } else {
        nextDomEventHandlers[en] = domEventHandlersUserDefined[en] as any;
      }
    }

    return nextDomEventHandlers;
  }, [domEventHandlersUserDefined, pasteHandler, props]);

  const listeners = useRef(new Set<() => void>());
  const contextValueRef = useRef(contextValue);

  useEffect(() => {
    contextValueRef.current = contextValue;
    listeners.current.forEach((cb) => cb());
  }, [contextValue]);

  const [floatingToolbarExtension] = useState(() => {
    return createFloatingToolbar({
      contextValue: {
        getValue: () => {
          return contextValueRef.current;
        },
        subscribe: (cb: () => void) => {
          listeners.current.add(cb);
          return () => listeners.current.delete(cb);
        }
      }
    });
  });

  /**
   * 不让用户修改的扩展
   */
  const [defaultExtensions] = useState(() => {
    return [
      {
        type: 'theme',
        extension: ({ theme }: { theme: Themes }) =>
          theme === 'light' ? oneLight : oneDark,
        compartment: comp.theme,
        options: {
          theme
        }
      },
      {
        type: 'updateListener',
        extension: createEditorInput(editorId, comp.history, getMaxLength, (value) =>
          inputProps.current.onChange(value)
        )
      },
      {
        type: 'taskTracker',
        extension: createTaskTracker(
          editorId,
          () => contextValueRef.current.contentDisabled
        )
      },
      {
        type: 'imagePasteTracker',
        extension: imagePasteTracker
      },
      {
        type: 'domEventHandlers',
        extension: EditorView.domEventHandlers(domEventHandlers),
        compartment: comp.domEvent
      },
      {
        type: 'completions',
        extension: createAutocompletion(props.completions),
        compartment: comp.autocompletion
      },
      {
        type: 'history',
        extension: history(),
        compartment: comp.history
      }
    ];
  });

  const [userDefindeExtension] = useState(() => {
    return globalConfig.codeMirrorExtensions(
      [
        // 横向换行
        {
          type: 'lineWrapping',
          extension: EditorView.lineWrapping
        },

        {
          type: 'keymap',
          extension: keymap.of(getDefaultKeymaps())
        },
        // 解决多行placeholder时，光标异常的情况
        {
          type: 'drawSelection',
          extension: drawSelection()
        },
        {
          type: 'markdown',
          extension: markdown({ codeLanguages: languages })
        },
        {
          type: 'linkShortener',
          extension: (options: any) =>
            createTextShortener(options as TextShortenerOptions),
          options: {
            maxLength: 30
          }
        },
        {
          type: 'floatingToolbar',
          extension: floatingToolbars.length > 0 ? floatingToolbarExtension : [],
          compartment: comp.floatingToolbar
        }
      ],
      { editorId, theme: theme, keyBindings: getDefaultKeymaps() }
    );
  });

  const [extensions] = useState(() => {
    return [...defaultExtensions, ...userDefindeExtension].map(produceExtension);
  });
  const resetHistory = useCallback(() => {
    if (codeMirrorUt.current) resetInputHistory(codeMirrorUt.current.view, comp.history);
  }, [comp.history]);

  useEffect(() => {
    const view = new EditorView({
      doc: props.modelValue,
      parent: inputWrapperRef.current!,
      extensions
    });

    const nc = new CodeMirrorUt(view, getMaxLength);
    codeMirrorUt.current = nc;

    setTimeout(() => {
      if (codeMirrorUt.current !== nc) return;
      nc.setTabSize(tabWidth);
      nc.setDisabled(!!disabled);
      nc.setReadOnly(props.readOnly!);
      if (props.placeholder) nc.setPlaceholder(props.placeholder);
      if (props.autoFocus) view.focus();

      noSet.current = false;
    }, 0);

    const ctrlZ = () => undo(view);
    const ctrlShiftZ = () => redo(view);
    const eventListener = (handlers: DOMEventHandlers) => {
      setDEHUD(handlers);
    };

    const sendEditorView = () => {
      bus.emit(editorId, GET_EDITOR_VIEW, view);
    };

    bus.on(editorId, {
      name: CTRL_Z,
      callback: ctrlZ
    });

    bus.on(editorId, {
      name: CTRL_SHIFT_Z,
      callback: ctrlShiftZ
    });

    // 原始事件
    bus.on(editorId, {
      name: EVENT_LISTENER,
      callback: eventListener
    });

    bus.on(editorId, {
      name: SEND_EDITOR_VIEW,
      callback: sendEditorView
    });

    // 主动触发一次获取编辑器视图
    bus.emit(editorId, GET_EDITOR_VIEW, view);

    return () => {
      // react18的严格模式会强制在开发环境让useEffect执行两次
      view.destroy();
      codeMirrorUt.current = null;
      bus.remove(editorId, CTRL_Z, ctrlZ);
      bus.remove(editorId, CTRL_SHIFT_Z, ctrlShiftZ);
      bus.remove(editorId, EVENT_LISTENER, eventListener);
      bus.remove(editorId, SEND_EDITOR_VIEW, sendEditorView);

      noSet.current = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const callback = async ({
      direct,
      params = {},
      source = 'interaction'
    }: ReplacePayload) => {
      // 公开 API 与直接设置 modelValue 一样属于程序化更新，不受原生 disabled/readOnly 约束；
      // 工具栏、快捷键和异步上传等用户交互则在真正写入前再次校验当前状态。
      const editor = codeMirrorUt.current;
      if (!editor) return;

      const replaceDisabled = () =>
        editor !== codeMirrorUt.current ||
        (contextValueRef.current.contentDisabled && source !== 'programmatic');

      if (replaceDisabled()) return;

      const applyReplace = async (nextParams: Record<string, unknown>) => {
        // CodeMirror 的文档不可变。选区移动不影响格式化，输入或换稿后丢弃旧结果和错误。
        const doc = editor.view.state.doc;
        const result = await directive2flag(direct, editor, nextParams);

        if (replaceDisabled()) return;
        if (direct === 'prettier' && editor.view.state.doc !== doc) return;
        if ('error' in result) {
          bus.emit(editorId, ERROR_CATCHER, result.error);
          return;
        }

        editor.replaceSelectedText(result.text, result.options, editorId);
      };

      // 弹窗插入图片时，将链接使用transformImgUrl转换后再插入
      if (direct === 'image' && params.transform) {
        const tv = props.transformImgUrl(params.url as string);

        if (tv instanceof Promise) {
          tv.then((url) => applyReplace({ ...params, url })).catch((err) => {
            console.error(err);
          });
        } else {
          await applyReplace({ ...params, url: tv });
        }
      } else {
        await applyReplace(params);
      }
    };
    // 注册指令替换内容事件
    bus.on(editorId, {
      name: REPLACE,
      callback
    });

    return () => {
      bus.remove(editorId, REPLACE, callback);
    };
  }, [editorId, props]);

  // =================

  // 主题变化切换扩展
  useEffect(() => {
    setTimeout(() => {
      codeMirrorUt.current?.view.dispatch({
        effects: comp.theme.reconfigure(theme === 'light' ? oneLight : oneDark)
      });
    }, 0);
  }, [comp.theme, theme]);

  // 更新方法变化
  useEffect(() => {
    setTimeout(() => {
      codeMirrorUt.current?.view.dispatch({
        effects: [
          comp.domEvent.reconfigure(EditorView.domEventHandlers(domEventHandlers)),
          comp.autocompletion.reconfigure(createAutocompletion(props.completions))
        ]
      });
    }, 0);
  }, [comp.autocompletion, comp.domEvent, domEventHandlers, props.completions]);

  // =================end

  useClientLayoutEffect(() => {
    // 在新 props 提交后立即同步，避免下一次用户输入仍基于旧文档。
    const editor = codeMirrorUt.current;
    if (editor && editor.getValue() !== props.modelValue.replace(/\r\n?/g, '\n')) {
      // 外部整体替换文档时，旧文档的粘贴结果不应写入新文档。
      editor.view.plugin(imagePasteTracker)?.pending.clear();
      editor.setValue(props.modelValue, comp.history);
    }
  }, [props.modelValue, comp.history]);

  useEffect(() => {
    if (noSet.current) {
      return;
    }
    codeMirrorUt.current?.setTabSize(tabWidth);
  }, [tabWidth]);

  useEffect(() => {
    if (noSet.current) {
      return;
    }

    codeMirrorUt.current?.setPlaceholder(props.placeholder);
  }, [props.placeholder]);

  useEffect(() => {
    if (noSet.current) {
      return;
    }

    codeMirrorUt.current?.setDisabled(!!disabled);
  }, [disabled]);

  useEffect(() => {
    if (noSet.current) {
      return;
    }

    codeMirrorUt.current?.setReadOnly(props.readOnly!);
  }, [props.readOnly]);

  /** 如果用户直接在组件上给floatingToolbars属性赋动态的值，会导致reconfigure抛错 */
  useToolbarEffect(() => {
    const _floatingToolbarExtension = userDefindeExtension.find(
      (extension) => extension.type === 'floatingToolbar'
    );

    if (!_floatingToolbarExtension?.compartment) {
      return;
    }

    if (floatingToolbars.length > 0) {
      codeMirrorUt.current?.view.dispatch({
        effects: _floatingToolbarExtension.compartment.reconfigure(
          getSourceExtension(_floatingToolbarExtension)
        )
      });
    } else
      codeMirrorUt.current?.view.dispatch({
        effects: _floatingToolbarExtension.compartment.reconfigure([])
      });
  }, floatingToolbars);

  // 附带的设置
  // useAttach(codeMirrorUt);

  return {
    inputWrapperRef,
    codeMirrorUt,
    resetHistory
  };
};

export default useCodeMirror;
