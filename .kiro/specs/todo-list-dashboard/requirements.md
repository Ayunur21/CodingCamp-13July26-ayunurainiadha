# Requirements Document

## Introduction

The Todo List Dashboard is a client-side web application built with HTML, CSS, and Vanilla JavaScript. It provides a personal productivity dashboard with five core features: a greeting widget, a focus timer, a to-do list, a quick links panel, and a light/dark mode toggle. All user data is persisted exclusively in the browser's LocalStorage. The application requires no backend, no framework, and no build tooling — it runs directly in a browser as a standalone web page.

## Glossary

- **Dashboard**: The single-page web application containing all five productivity widgets.
- **Greeting_Widget**: The UI component that displays the current time, date, and a personalized greeting message.
- **Focus_Timer**: The UI component implementing a 25-minute countdown timer with Start, Stop, and Reset controls.
- **Todo_List**: The UI component that manages a collection of tasks with add, edit, complete, delete, and sort operations.
- **Quick_Links**: The UI component that displays user-defined bookmark buttons that open external URLs.
- **Theme_Toggle**: The UI control that switches the Dashboard between light and dark visual themes.
- **LocalStorage**: The browser-native `window.localStorage` API used as the sole persistence mechanism.
- **Task**: A single item in the Todo_List, consisting of a text description and a completion status.
- **Link**: A single entry in Quick_Links, consisting of a display label and a URL.
- **User_Name**: A custom string entered by the user to personalize the greeting message.

---

## Requirements

### Requirement 1: Display Real-Time Greeting

**User Story:** As a user, I want to see the current time, date, and a personalized greeting when I open the Dashboard, so that I have immediate context about the time of day.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time in HH:MM format, updated every 60 seconds.
2. THE Greeting_Widget SHALL display the current date showing the full weekday name, full month name, day number, and 4-digit year (e.g., "Monday, July 14, 2025").
3. WHEN the current hour is between 05:00 and 11:59, THE Greeting_Widget SHALL display the greeting "Good Morning".
4. WHEN the current hour is between 12:00 and 17:59, THE Greeting_Widget SHALL display the greeting "Good Afternoon".
5. WHEN the current hour is between 18:00 and 21:59, THE Greeting_Widget SHALL display the greeting "Good Evening".
6. WHEN the current hour is between 22:00 and 04:59 inclusive, THE Greeting_Widget SHALL display the greeting "Good Night".
7. WHEN a User_Name has been saved in LocalStorage, THE Greeting_Widget SHALL append the User_Name to the greeting message separated by a comma and space (e.g., "Good Morning, Alex").
8. WHEN no User_Name has been saved in LocalStorage, THE Greeting_Widget SHALL display the greeting without a name suffix.
9. WHEN the Dashboard becomes interactive, THE Greeting_Widget SHALL render the initial greeting, time, and date within 1 second.
10. IF the stored User_Name exceeds 50 characters, THEN THE Greeting_Widget SHALL truncate the displayed name to 50 characters.

---

### Requirement 2: Custom Name Input

**User Story:** As a user, I want to enter and save my name so that the greeting is personalized with my name.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL provide an input field that accepts a User_Name string of 1 to 50 printable Unicode characters, and SHALL prevent entry of additional characters once the 50-character limit is reached.
2. WHEN the user submits a User_Name, THE Dashboard SHALL save the User_Name to LocalStorage under the key `"user_name"`.
3. WHEN the user submits a User_Name, THE Greeting_Widget SHALL update the displayed greeting to include the new User_Name within 100 milliseconds.
4. IF the user submits an empty string as User_Name, THEN THE Dashboard SHALL retain the previously saved User_Name in LocalStorage without modification AND the Greeting_Widget SHALL continue displaying the prior User_Name.
5. WHEN the Dashboard loads and becomes interactive, THE Greeting_Widget SHALL read the User_Name from LocalStorage under the key `"user_name"` and pre-populate the greeting within 500 milliseconds.
6. WHEN the Dashboard loads and no User_Name exists in LocalStorage, THE Greeting_Widget SHALL display the greeting without a name suffix.

---

### Requirement 3: Focus Timer Countdown

**User Story:** As a user, I want a 25-minute countdown timer so that I can use the Pomodoro technique to manage my focus sessions.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialize with a countdown value of 25 minutes (1500 seconds) on first load.
2. WHEN the user activates the Start control, THE Focus_Timer SHALL begin decrementing the countdown by one second per second.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL display the remaining time in MM:SS format with both MM and SS zero-padded to two digits (e.g., "05:03").
4. WHEN the user activates the Stop control, THE Focus_Timer SHALL pause the countdown and retain the current remaining time.
5. WHEN the user activates the Reset control, THE Focus_Timer SHALL stop the countdown and restore the display to 25:00.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop decrementing, display 00:00, and play an audible alert of 1 to 3 seconds duration.
7. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL disable the Start control.
8. WHILE the Focus_Timer is paused or reset, THE Focus_Timer SHALL disable the Stop control.
9. IF the user activates the Start control while the Focus_Timer is already counting down, THEN THE Focus_Timer SHALL ignore the activation and preserve the current countdown state.

---

### Requirement 4: To-Do List Task Management

**User Story:** As a user, I want to add, edit, complete, and delete tasks so that I can track and manage my work items.

#### Acceptance Criteria

1. THE Todo_List SHALL provide an input field that accepts task descriptions up to 500 characters and a submit control for adding new Tasks.
2. WHEN the user submits a new Task with a non-empty description of up to 500 characters, THE Todo_List SHALL append the Task to the bottom of the list with an incomplete status and save the updated task collection to LocalStorage.
3. IF the user submits an empty task description, THEN THE Todo_List SHALL reject the submission and display an inline validation message.
4. WHEN the user activates the edit control for a Task, THE Todo_List SHALL replace the Task's display text with an editable input field pre-populated with the current description, and SHALL hide the edit and delete controls for that Task while in edit mode.
5. WHEN the user confirms an edit with a non-empty description of up to 500 characters, THE Todo_List SHALL update the Task's description and save the updated task collection to LocalStorage.
6. IF the user confirms an edit with an empty description, THEN THE Todo_List SHALL retain the original Task description without modification.
7. WHEN the user activates the complete control for a Task, THE Todo_List SHALL toggle the Task's completion status and save the updated task collection to LocalStorage.
8. WHEN a Task has a completed status, THE Todo_List SHALL render the Task text with a strikethrough style.
9. WHEN the user activates the delete control for a Task, THE Todo_List SHALL remove the Task from the list and save the updated task collection to LocalStorage.
10. THE Todo_List SHALL provide a sort control that orders Tasks with incomplete Tasks displayed before completed Tasks, preserving the original insertion order within each group.
11. WHEN the Dashboard loads, THE Todo_List SHALL read the task collection from LocalStorage and render all saved Tasks; IF no task data exists in LocalStorage, THEN THE Todo_List SHALL render an empty list.
12. IF a LocalStorage write operation fails when saving Tasks, THEN THE Todo_List SHALL display an inline error message indicating that the save operation failed.

---

### Requirement 5: Quick Links Management

**User Story:** As a user, I want to save and open my favorite website links from the Dashboard so that I can access them with one click.

#### Acceptance Criteria

1. THE Quick_Links panel SHALL provide an input field for a display label (up to 50 characters) and a URL input field (up to 2048 characters), and a submit control for adding a new Link.
2. WHEN the user submits a new Link with a non-empty label and a non-empty URL that begins with "http://" or "https://", THE Quick_Links panel SHALL add the Link as a button and save the updated link collection to LocalStorage.
3. IF the user submits a Link with an empty label or an empty URL, THEN THE Quick_Links panel SHALL reject the submission and display an inline validation message identifying which field is missing.
4. IF the user submits a URL that does not begin with "http://" or "https://", THEN THE Quick_Links panel SHALL reject the submission and display an inline validation message indicating the URL format requirement.
5. WHEN the user activates a Link button, THE Dashboard SHALL open the corresponding URL in a new browser tab.
6. WHEN the user activates the delete control for a Link, THE Quick_Links panel SHALL remove the Link and save the updated link collection to LocalStorage.
7. WHEN the Dashboard loads, THE Quick_Links panel SHALL read the link collection from LocalStorage and render all saved Links as buttons within 500 milliseconds.

---

### Requirement 6: Light/Dark Mode Theme Toggle

**User Story:** As a user, I want to switch between light and dark themes so that I can use the Dashboard comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE Theme_Toggle SHALL provide a single control that switches the Dashboard between light and dark themes AND SHALL visually indicate the currently active theme at all times.
2. WHEN the user activates the Theme_Toggle, THE Dashboard SHALL switch to the opposite theme within 300 milliseconds and save the selected theme identifier to LocalStorage.
3. WHEN the Dashboard loads, THE Dashboard SHALL read the saved theme identifier from LocalStorage and apply the corresponding theme before rendering visible content.
4. WHEN no theme preference has been saved in LocalStorage, THE Dashboard SHALL apply the light theme as the default.
5. IF the theme value read from LocalStorage is not "light" or "dark", THEN THE Dashboard SHALL apply the light theme as the fallback AND overwrite the invalid value in LocalStorage with "light".

---

### Requirement 7: Data Persistence Across Sessions

**User Story:** As a user, I want my tasks, links, name, and theme preference to persist between browser sessions so that I do not lose my data when I close the tab.

#### Acceptance Criteria

1. THE Dashboard SHALL save all Task changes (add, edit, complete, delete) to LocalStorage under a dedicated key immediately upon each change.
2. THE Dashboard SHALL save all Link changes (add, delete) to LocalStorage under a dedicated key immediately upon each change.
3. THE Dashboard SHALL save the User_Name to LocalStorage under a dedicated key when the user submits a new name.
4. THE Dashboard SHALL save the theme preference as exactly "light" or "dark" to LocalStorage under a dedicated key when the user activates the Theme_Toggle.
5. WHEN the Dashboard loads, THE Dashboard SHALL restore all persisted data (Tasks, Links, User_Name, theme preference) from LocalStorage before displaying interactive content.
6. WHEN the Dashboard loads and LocalStorage contains no data for a given key, THE Dashboard SHALL apply the defined default for that data type (empty list for Tasks and Links, no name for User_Name, light theme for theme preference).
7. IF a LocalStorage read or write operation throws an exception, THEN THE Dashboard SHALL catch the exception, log it to the browser console, and display a non-blocking inline notice informing the user that data may not be saved.

---

### Requirement 8: Responsive and Performant UI

**User Story:** As a user, I want the Dashboard to load quickly and respond without lag so that my productivity is not interrupted.

#### Acceptance Criteria

1. THE Dashboard SHALL render all visible content within 2 seconds of navigation start, measured on a connection of at least 10 Mbps download speed and 50ms round-trip latency.
2. WHEN the user interacts with any Dashboard control, THE Dashboard SHALL update the visible UI state within 100 milliseconds of the interaction event.
3. IF a UI update cannot complete within 100 milliseconds, THEN THE Dashboard SHALL display a loading indicator within 100 milliseconds of the interaction event and complete the update within 3 seconds.
4. THE Dashboard SHALL satisfy all acceptance criteria in this document without errors or missing content on the latest stable versions of Chrome, Firefox, Edge, and Safari.
5. THE Dashboard SHALL display all content without a horizontal scrollbar at any integer viewport width between 320px and 2560px inclusive.

---

### Requirement 9: Codebase Structure

**User Story:** As a developer, I want the project files to follow a defined folder structure so that the codebase remains clean and maintainable.

#### Acceptance Criteria

1. THE Dashboard SHALL load styles from exactly one CSS file located at `css/style.css`, and no other CSS files SHALL be linked in `index.html`.
2. THE Dashboard SHALL load scripts from exactly one JavaScript file located at `js/app.js`, and no other JavaScript files SHALL be linked or imported in `index.html`.
3. THE Dashboard SHALL be launched by opening a single `index.html` file in a browser with no build tool, package manager, or local server required, and all assets SHALL resolve correctly using relative paths.
