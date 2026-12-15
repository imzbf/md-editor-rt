import {
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import Icon from '~/components/Icon';
import Modal from '~/components/Modal';
import { globalConfig, prefix } from '~/config';
import { EditorContext } from '~/context';
import { ERROR_CATCHER, UPLOAD_IMAGE } from '~/static/event-name';
import { base642File } from '~/utils';
import { getGlobalExtension } from '~/utils/dom';
import bus from '~/utils/event-bus';
interface ClipModalProps {
  visible: boolean;
  onCancel: () => void;
  onOk: (data?: any) => void;
}

let cropper: any = null;

const ClipModal = (props: ClipModalProps) => {
  const editorConext = useContext(EditorContext);
  const { editorId, usedLanguageText, rootRef } = editorConext;

  const Cropper = globalConfig.editorExtensions.cropper!.instance;

  const uploadRef = useRef<HTMLInputElement>(null);
  const uploadImgRef = useRef<HTMLImageElement>(null);

  // 预览框
  const previewTargetRef = useRef<HTMLDivElement>(null);

  const [data, setData] = useState({
    cropperInited: false,
    imgSelected: false,
    imgSrc: '',
    // 是否全屏
    isFullscreen: false
  });

  useEffect(() => {
    // 显示时构建实例及监听事件
    if (props.visible && !data.cropperInited) {
      // 直接定义onchange，防止创建新的实例时遗留事件
      (uploadRef.current as HTMLInputElement).onchange = () => {
        const CropperConstructor = Cropper || getGlobalExtension('Cropper');
        if (typeof CropperConstructor !== 'function') {
          bus.emit(editorId, ERROR_CATCHER, {
            name: 'Cropper',
            message: 'Cropper is undefined'
          });
          return;
        }

        const fileList = (uploadRef.current as HTMLInputElement).files || [];

        if (fileList?.length > 0) {
          const fileReader = new FileReader();

          fileReader.onload = (e: any) => {
            setData((_data) => ({
              ..._data,
              imgSelected: true,
              imgSrc: e.target.result
            }));
          };

          fileReader.readAsDataURL(fileList[0]);
        }
      };
    }
  }, [props.visible, data.cropperInited, Cropper, editorId]);

  useEffect(() => {
    (previewTargetRef.current as HTMLImageElement)?.setAttribute('style', '');
  }, [data.imgSelected]);

  useEffect(() => {
    cropper?.destroy();
    (previewTargetRef.current as HTMLImageElement)?.setAttribute('style', '');

    const CropperConstructor = Cropper || getGlobalExtension('Cropper');
    if (uploadImgRef.current && data.imgSrc && typeof CropperConstructor === 'function') {
      cropper = new CropperConstructor(uploadImgRef.current, {
        viewMode: 2,
        preview: (rootRef!.current?.getRootNode() as Document | ShadowRoot).querySelector(
          `.${prefix}-clip-preview-target`
        )
      });
    }
  }, [Cropper, data.imgSrc, data.isFullscreen, rootRef]);

  // 弹出层宽度
  const modalSize = useMemo(() => {
    return data.isFullscreen
      ? {
          width: '100%',
          height: '100%'
        }
      : {
          width: '668px',
          height: '392px'
        };
  }, [data.isFullscreen]);

  const reset = () => {
    cropper.clear();
    cropper.destroy();
    cropper = null;
    (uploadRef.current as HTMLInputElement).value = '';
    setData((_data) => ({
      ..._data,
      imgSrc: '',
      imgSelected: false
    }));
  };

  const onAdjust = useCallback((isFullscreen: boolean) => {
    setData((_data) => ({
      ..._data,
      isFullscreen
    }));
  }, []);

  return useMemo(() => {
    return (
      <Modal
        className={`${prefix}-modal-clip`}
        title={usedLanguageText.clipModalTips?.title}
        visible={props.visible}
        onClose={props.onCancel}
        showAdjust
        isFullscreen={data.isFullscreen}
        onAdjust={onAdjust}
        {...modalSize}
      >
        <div className={`${prefix}-form-item ${prefix}-clip`}>
          <div className={`${prefix}-clip-main`}>
            {data.imgSelected ? (
              <div className={`${prefix}-clip-cropper`}>
                <img
                  src={data.imgSrc}
                  ref={uploadImgRef}
                  style={{ display: 'none' }}
                  alt=""
                />
                <div className={`${prefix}-clip-delete`} onClick={reset}>
                  <Icon name="delete" />
                </div>
              </div>
            ) : (
              <button
                className={`${prefix}-clip-upload`}
                type="button"
                onClick={() => {
                  (uploadRef.current as HTMLInputElement).click();
                }}
                aria-label={usedLanguageText.imgTitleItem?.upload}
              >
                <Icon name="upload" />
              </button>
            )}
          </div>
          <div className={`${prefix}-clip-preview`}>
            <div className={`${prefix}-clip-preview-target`} ref={previewTargetRef}></div>
          </div>
        </div>
        <div className={`${prefix}-form-item`}>
          <button
            className={`${prefix}-btn`}
            type="button"
            onClick={() => {
              if (cropper) {
                const cvs: HTMLCanvasElement = cropper.getCroppedCanvas();
                bus.emit(
                  editorId,
                  UPLOAD_IMAGE,
                  [base642File(cvs.toDataURL('image/png'))],
                  props.onOk
                );

                reset();
              }
            }}
          >
            {usedLanguageText.linkModalTips?.buttonOK}
          </button>
        </div>
        <input
          ref={uploadRef}
          accept="image/*"
          type="file"
          multiple={false}
          style={{ display: 'none' }}
          aria-hidden="true"
        />
      </Modal>
    );
  }, [
    usedLanguageText.clipModalTips?.title,
    usedLanguageText.linkModalTips?.buttonOK,
    usedLanguageText.imgTitleItem?.upload,
    props.visible,
    props.onCancel,
    props.onOk,
    data.isFullscreen,
    data.imgSelected,
    data.imgSrc,
    onAdjust,
    modalSize,
    editorId
  ]);
};

export default memo(ClipModal);
