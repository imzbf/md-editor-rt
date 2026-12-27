import { RefObject, useCallback, useContext } from 'react';

import CodeMirrorUt from '../codemirror';
import { ContentProps } from '../props';

import { EditorContext } from '~/context';
import { ERROR_CATCHER, UPLOAD_IMAGE } from '~/static/event-name';
import bus from '~/utils/event-bus';
import { handleImagePaste } from '~/utils/pasted-images';
import { emitReplace } from '~/utils/replace';

/**
 * 处理粘贴板
 */
const usePasteUpload = (
  props: ContentProps,
  codeMirrorUt: RefObject<CodeMirrorUt | null>
) => {
  const { editorId } = useContext(EditorContext);

  // 粘贴板上传
  const pasteHandler = useCallback(
    (e: ClipboardEvent) => {
      if (!e.clipboardData) {
        return;
      }

      // 处理文件
      if (e.clipboardData.files.length > 0) {
        const { files } = e.clipboardData;

        bus.emit(
          editorId,
          UPLOAD_IMAGE,
          Array.from(files).filter((file) => {
            return /image\/.*/.test(file.type);
          })
        );

        e.preventDefault();
        return;
      }
      const targetValue = e.clipboardData.getData('text/plain');

      const editor = codeMirrorUt.current;
      if (
        editor &&
        handleImagePaste(e, editor, editorId, targetValue, props.transformImgUrl)
      ) {
        return;
      }

      // 识别vscode代码
      if (props.autoDetectCode && e.clipboardData.types.includes('vscode-editor-data')) {
        const vscCoodInfo = JSON.parse(e.clipboardData.getData('vscode-editor-data'));

        emitReplace(editorId, {
          direct: 'code',
          params: {
            mode: vscCoodInfo.mode,
            text: e.clipboardData.getData('text/plain')
          }
        });

        e.preventDefault();
        return;
      }

      if (
        props.maxLength &&
        targetValue.length + props.modelValue.length > props.maxLength
      ) {
        bus.emit(editorId, ERROR_CATCHER, {
          name: 'overlength',
          message: 'The input text is too long',
          data: targetValue
        });
      }
    },
    [codeMirrorUt, editorId, props]
  );

  return pasteHandler;
};
export default usePasteUpload;
