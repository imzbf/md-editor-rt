import { useContext, useEffect } from 'react';
import { ContentPreviewProps } from '../props';
import { EditorContext } from '~/context';
import { TASK_PREVIEW_CHANGED } from '~/static/event-name';
import bus from '~/utils/event-bus';
import { handleTaskClick } from '~/utils/preview-task';

export const useTaskState = (
  props: ContentPreviewProps,
  html: string,
  renderedSource: string
) => {
  const { editorId, rootRef, setting } = useContext(EditorContext);
  const preview = props.previewOnly ? props : undefined;

  // 只在预览实际提交后重置位置，保存时的独立编译不能改变复选框的行号。
  useEffect(() => {
    if (!props.previewOnly) {
      const active = setting.preview && html.includes('task-list-item-checkbox');
      bus.emit(editorId, TASK_PREVIEW_CHANGED, active ? renderedSource : undefined);
    }
  }, [editorId, html, renderedSource, props.previewOnly, setting.preview]);

  // 委托到稳定的根节点，避免重建预览后遗漏或重复绑定。
  useEffect(() => {
    const root = rootRef?.current;
    if (!root) return;
    const listener = (event: MouseEvent) =>
      handleTaskClick(event, editorId, preview, renderedSource);
    // 自定义预览可能拦截冒泡，在捕获阶段处理当前编辑器内的任务。
    root.addEventListener('click', listener, true);
    return () => root.removeEventListener('click', listener, true);
  }, [editorId, rootRef, preview, renderedSource]);
};
