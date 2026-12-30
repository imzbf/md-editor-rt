import { useContext, useEffect, useRef } from 'react';
import { ContentPreviewProps } from '../props';
import { EditorContext } from '~/context';
import { createImageZoom } from '~/utils/image-zoom';

/**
 * 放大图片
 *
 * @param props 基础属性
 * @param html 编译后的html
 * @param key 预览节点的 key，变化时节点会重建
 */
const useZoom = (props: ContentPreviewProps, html: string, key: string) => {
  const { editorId, rootRef, setting } = useContext(EditorContext);
  const syncZoom = useRef(createImageZoom()).current;

  // DOM 更新后按实际节点同步；单独处理卸载，避免每次渲染都关闭仍有效的图片。
  useEffect(() => {
    if (props.noImgZoomIn || !setting.preview) {
      syncZoom([]);
      return;
    }

    // 直接在本实例内查找，兼容 Shadow DOM 和尚未插入文档的容器。
    const preview = rootRef?.current?.querySelector(
      `#${CSS.escape(editorId + '-preview')}`
    );
    syncZoom(
      Array.from(preview?.querySelectorAll<HTMLElement>('img:not(.not-zoom)') || [])
    );
  }, [editorId, html, key, props.noImgZoomIn, rootRef, setting.preview, syncZoom]);

  useEffect(() => () => syncZoom([]), [syncZoom]);
};

export default useZoom;
