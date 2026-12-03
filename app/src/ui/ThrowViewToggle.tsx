import { BoardToolButton } from './BoardToolButton';
import { boardToolLabels } from './boardToolLabels';
import { useSettingsStore } from './settingsStore';

/**
 * A small button that swaps how the shooter throws: the shuffle stick in the
 * panel under the board, or a pull-back on the board itself (D-30). The
 * choice is saved with the settings.
 */
export const ThrowViewToggle = () => {
  const throwView = useSettingsStore((state) => state.throwView);
  const setThrowView = useSettingsStore((state) => state.setThrowView);
  const onStick = throwView === 'stick';
  return (
    <BoardToolButton
      lines={onStick ? boardToolLabels.boardAim : boardToolLabels.stickView}
      onPress={() => setThrowView(onStick ? 'board' : 'stick')}
      accessibilityLabel={
        onStick ? 'Aim on the board' : 'Use the shuffle stick'
      }
      accessibilityHint="Changes how you throw"
    />
  );
};
