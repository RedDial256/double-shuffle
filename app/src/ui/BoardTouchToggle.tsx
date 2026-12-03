import { BoardToolButton } from './BoardToolButton';
import { useThrowStore } from './throwStore';

/**
 * In the board view, switches what a drag on the board does: throw by
 * pulling back from the cube, or move the cube along the starting line
 * (D-36). It lights up while a drag moves the cube.
 */
export const BoardTouchToggle = () => {
  const boardTouchMode = useThrowStore((state) => state.boardTouchMode);
  const setBoardTouchMode = useThrowStore((state) => state.setBoardTouchMode);
  const moving = boardTouchMode === 'move';
  return (
    <BoardToolButton
      lines={['Move', 'cube']}
      selected={moving}
      onPress={() => setBoardTouchMode(moving ? 'throw' : 'move')}
      accessibilityLabel="Move the cube"
      accessibilityHint={
        moving
          ? 'Dragging on the board moves the cube. Press to throw instead'
          : 'Dragging on the board throws. Press to move the cube instead'
      }
    />
  );
};
