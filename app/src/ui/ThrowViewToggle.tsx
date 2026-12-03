import { BoardToolButton } from './BoardToolButton';
import { useSettingsStore } from './settingsStore';

const boardAimLabel = ['Board', 'aim'] as const;
const stickViewLabel = ['Stick', 'view'] as const;

/**
 * A small button that swaps how the shooter throws: the shuffle stick in the
 * panel under the board, or a pull-back on the board itself (D-30). The
 * choice is saved with the settings. It keeps its size in both views.
 */
export const ThrowViewToggle = () => {
  const throwView = useSettingsStore((state) => state.throwView);
  const setThrowView = useSettingsStore((state) => state.setThrowView);
  const onStick = throwView === 'stick';
  return (
    <BoardToolButton
      lines={onStick ? boardAimLabel : stickViewLabel}
      allLabels={[boardAimLabel, stickViewLabel]}
      onPress={() => setThrowView(onStick ? 'board' : 'stick')}
      accessibilityLabel={
        onStick ? 'Aim on the board' : 'Use the shuffle stick'
      }
      accessibilityHint="Changes how you throw"
    />
  );
};
