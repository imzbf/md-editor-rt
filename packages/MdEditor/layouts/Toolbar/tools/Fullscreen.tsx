import { memo, useContext } from 'react';
import Icon from '~/components/Icon';
import { prefix } from '~/config';
import { EditorContext } from '~/context';
import { CHANGE_FULL_SCREEN } from '~/static/event-name';
import { classnames } from '~/utils';
import bus from '~/utils/event-bus';

const ToolbarFullscreen = () => {
  const {
    editorId,
    setting,
    usedLanguageText: ult,
    showToolbarName,
    disabled
  } = useContext(EditorContext);

  return (
    <button
      className={classnames([
        `${prefix}-toolbar-item`,
        setting.fullscreen && `${prefix}-toolbar-active`,
        disabled && `${prefix}-disabled`
      ])}
      title={ult.toolbarTips?.fullscreen}
      aria-label={ult.toolbarTips?.fullscreen}
      disabled={disabled}
      onClick={() => {
        bus.emit(editorId, CHANGE_FULL_SCREEN);
      }}
      type="button"
    >
      <Icon name={setting.fullscreen ? 'fullscreen-exit' : 'fullscreen'} />

      {showToolbarName && (
        <div className={`${prefix}-toolbar-item-name`}>{ult.toolbarTips?.fullscreen}</div>
      )}
    </button>
  );
};

export default memo(ToolbarFullscreen);
