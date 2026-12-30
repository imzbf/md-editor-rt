import { RefObject, useContext } from 'react';
import CodeMirrorUt from '../codemirror';
import { EditorContext } from '~/context';
import { TEXTAREA_FOCUS } from '~/static/event-name';
import { FocusOption } from '~/type';
import eventBus from '~/utils/event-bus';
/**
 * 一些附带的设置
 *
 * @deprecated 暂时没啥用
 */
const useAttach = (codeMirrorUt: RefObject<CodeMirrorUt | undefined>) => {
  const { editorId } = useContext(EditorContext);

  eventBus.on(editorId, {
    name: TEXTAREA_FOCUS,
    callback(options: FocusOption) {
      codeMirrorUt.current?.focus(options);
    }
  });
};

export default useAttach;
