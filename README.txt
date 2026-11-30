STRONGER — VERSION 8

This version builds on STRONGER Version 3 and adds your eight captured Hevy training blocks.

PROGRAMME
- 8 blocks, 3 weeks each (24 weeks total)
- Four sessions per block: Upper Body 1, Upper Body 2, Lower Body 1, Lower Body 2
- Sets, reps, exercise notes and rest intervals are stored with each routine
- The same four sessions repeat across the three weeks in each block
- Block 9 can be added later by extending programme-data.js

TRACKING
- Workout history and personal bests are retained in the existing stronger-v1 local storage key.
- Export your workout data regularly using Progress > Export my workout data.
- Data remains stored locally on each device/browser and does not automatically sync between devices.

EDITING
- Use Customise My Workouts to swap or add exercises from the exercise library.
- Use the optional superset letter field to group exercises with the same letter.
- Changes are saved on this device. Selecting another programme week loads that week's block routines.

INSTALL / UPDATE
- Upload the contents of this ZIP to the root of your GitHub Pages repository, replacing the existing app files.
- Keep the file names and folder structure unchanged.
- The service worker cache has been bumped to v8 so the updated app can load.
- Do not clear browser/app storage or uninstall the app during the update.


VERSION 7 FIX
- Corrected exercise library construction so the editor initializes fully and its Save Changes / Close buttons are bound.


VERSION 8
- Added Add Past Workout in Progress. Enter a workout date, choose a session, and enter weights/reps by set.
- Past entries are included in history and can update personal bests, but do not mark that session as completed in the current programme week.
- Previous-session references are ordered by the actual workout date.
