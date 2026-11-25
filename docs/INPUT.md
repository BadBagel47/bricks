# Input

The engine receives the same action names from every input method: movement, soft drop, both rotations, Hard Drop, Hold and Pause. Inputs remain outside the gameplay engine.

## Keyboard

Arrow keys move and soft-drop; Z/X rotate (↑ also rotates clockwise); Space Hard Drops; C Holds (Shift also holds); P or Escape pauses. Since F-065 every action has a first key and an optional second key, both remappable in Settings → Keyboard (the second can be removed); left and right Shift, Ctrl, Alt and Meta count as one key. Movement and soft drop repeat while held. Personal Settings allows conflict-checked remapping and Reset to Defaults.

## Touch

The default mobile layout puts a directional pad and A/B-style rotation buttons below the playfield, with Hard Drop, optional Hold and Pause nearby. Holding movement or soft-drop buttons repeats the action. Touch controls can be resized, moved to a left-handed layout, or hidden while a gamepad is connected. With the Split layout and two rotate buttons, the Hold button sits with the rotate buttons (F-060: below the orange one or in the top corner, chosen in Settings → Hold button while the owner tries both).

The optional Swipe layout uses a tap for clockwise rotation, horizontal swipes for movement, downward swipes for Soft Drop, and an upward swipe for Hard Drop. Swipe thresholds reduce accidental input.

## Gamepads

The app polls the browser Gamepad API. Standard mappings use D-pad left/right/down, A/B for rotation, X for Hard Drop, Y for Hold and Start for Pause. The left analog stick also moves and soft-drops. Button assignments can be remapped and reset in Personal Settings. A connection status is shown during play; disconnecting returns control to keyboard or touch without interrupting the game.

Browser, operating-system and device support varies. Gamepad polling and touch behavior need verification on physical hardware in addition to the automated mapping and gesture tests.


Since F-066 the start screen, the pause dialog and the result screens can be used with the arrow keys (they move the yellow highlight) and Enter or Space. Since F-068 the touch controls appear only on devices with a touch screen.

Since F-071 the arrow keys also reach the fullscreen and Settings buttons on the start screen (loop: 1 Player, 2 Players, High Scores, fullscreen, Settings) and work in Settings: up and down move between settings, left and right change them. Shift-click or Shift+Enter on Settings shows every setting for that visit (F-070).
