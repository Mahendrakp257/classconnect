# ClassConnect — Class-space prototype (V21 Module Navigation)

A Node.js + Express web app for the class. This version includes the full front-end experience and a shared backend starter.

## Included
- USN-only entry validation for `1AY25IS114` through `1AY25IS169` (no Gmail, email/password, or Supabase authentication). This is not identity authentication.
- Cinematic C-section introduction and compact dashboard.
- Eight subject spaces and category navigation for doubts, materials/resources, PPTs, assignments, previous-year papers, EPV, and related class content.
- Anonymous doubt posting, subject-linked teaching-session UI, class pulse notifications, assignment activity, and shared state sync with the server.
- Assignment questions separated from community solutions in the UI.
- Module 1–Module 5 navigation in every subject section except Doubts Session, including Materials, PPTs, Assignments, Previous Year Papers, EPV, and resource suggestions. Files are tagged with the selected module and appear only under that module. Older resources without a module are treated as Module 1.
- Resource/file uploads (PDF, images, office documents, text; max 150 MB per file).
- Whiteboard with pen colour/size, partial eraser, image insertion, clear board, PNG/PDF export, board-only recording, recording indicator, saved explanation records, and local recording library.
- Low-data mode. No text-to-speech/read-aloud feature.
- Explicit routes for `index.html`, `style.css`, and `script.js` so the site styles load without exposing the project root as a static directory.

## Run on Windows
1. Extract the ZIP.
2. Open VS Code's terminal in the `classconnect_cinematic` folder (the same folder that contains `package.json`).
3. Run `npm install`.
4. Run `npm start`.
5. Open `http://localhost:3000` in your browser.

Keep the terminal running while using the site. Health check: `http://localhost:3000/api/health`.

## Important: prototype vs production
This is a complete feature-rich **prototype**, not a production-ready anonymous learning platform. Do not publish it publicly with real student data yet.

- USN entry only validates the range; it does not verify that a person owns that USN.
- The shared JSON state API is a starter store and is not safe for heavy concurrent use or multi-server deployment.
- The UI separates official assignment questions and community solutions, but **secure admin-only publishing is not yet enforced**. Add authenticated admin roles before public use.
- File uploads are extension-filtered and size-limited, but need malware scanning, stricter content validation, quotas, and moderation before public launch.
- The teaching session, participant mute/camera defaults, and listener joining are UI/demo controls only. This HTTP server does not provide real multi-device audio/video, voice masking, or real-time synchronized whiteboard collaboration.
- Whiteboard recording captures the board in the current browser only, not microphones or other participants. Local recordings are not automatically shared across devices.
- Production deployment needs real authentication/authorization, database transactions, backups, abuse reporting/moderation, secure file/object storage, and a real-time service (e.g. WebRTC signaling) for live sessions.

## Login choice
This version intentionally uses the original USN-only entry screen. It does not ask for Gmail, email, or a password and does not require Supabase credentials.

## Deployment
Deploy only to a Node.js host with persistent storage for `data/` and `uploads/`. For public use, first implement the security and real-time features listed above. Do not commit private credentials to this folder.

## V17 update: anonymous answers
- Students can post anonymous answers directly under each subject doubt.
- Answers are stored with the doubt in the same shared-state mechanism as the existing prototype.
- The server syncs shared state when accessed through the same running/hosted server. A locally opened HTML file or separate independent servers will not share the same data.
- USN-only entry is not identity verification. Before inviting the whole class, add proper server-side authorization, input validation, and abuse controls; do not treat the current prototype as a secure private system.

## V18 update: Materials Hub and resource suggestions
- Materials, PPTs, previous-year papers, and EPV resources can be uploaded into the selected subject and opened from the resource list.
- A new “Suggest a resource” section lets classmates upload a file and send it to a review queue.
- Approving a suggestion publishes it into the selected resource category; removing it drops it from the queue.
- Uploads are limited to 150 MB and the existing server-side extension allowlist applies.
- Important: the review controls are prototype-only and are not protected by an admin identity. Do not use this as a public admin workflow until server-side roles/authorization, file validation and moderation are implemented.


## V19 update: server-checked admin panel
- Added separate **Admin access** in the top bar. Student entry remains USN-only; no Gmail/email/password student login was added.
- Admin can approve or reject resource suggestions. Approval publishes the resource into the chosen subject/category.
- Server checks an admin bearer token for approve/reject and direct publishing of class resources. Students can submit a new pending suggestion, but cannot alter existing review items through the state API.
- Admin password is configured outside the source code with the `CLASSCONNECT_ADMIN_PASSWORD` environment variable. If it is not set, admin sign-in stays disabled.

### Set the admin password on Windows PowerShell
In the VS Code terminal, run this in the same terminal window before `npm start` (choose your own long password):

```powershell
$env:CLASSCONNECT_ADMIN_PASSWORD = "choose-a-long-unique-password"
npm start
```

Keep that terminal open while using the site. If you close it, set the variable again before restarting. Do not share this password with classmates.

**Important:** V19 is still a prototype, not production-safe. Admin tokens are held in server memory and expire when the server restarts. The USN field is not identity verification; the JSON-file store, public uploads, and other app workflows still need production-grade authorization, moderation, validation, backups, and database storage before public deployment.


## V20 update: admin panel click fix
- Clicking **Admin access** now opens an in-page password dialog instead of a browser prompt, which can be blocked or easy to miss.
- The dialog displays server errors directly (including when `CLASSCONNECT_ADMIN_PASSWORD` has not been configured).
- Admin password still must be set in the same PowerShell terminal before `npm start`.


## V21 module navigation
- Open any subject and choose a section other than **Doubts Session**.
- Use the **Module 1** through **Module 5** buttons to jump directly between modules.
- While signed in as admin, uploaded resources are saved to the currently selected module.
- Assignment questions/solutions and student resource suggestions also carry the selected module. Approving a suggestion keeps its module.
- Doubts Session is intentionally unchanged and does not show module tabs.

## Deletion controls (V22)
- Admin can delete uploaded resource files (materials, papers, textbooks, lab files, etc.). The admin-only server endpoint removes the stored upload and its metadata.
- Participants can delete doubts they posted from the same browser identity; admin can delete any doubt.
- A person who records a whiteboard video can delete that recording from the current browser session.
- Whiteboard recordings in this prototype are browser-local (not shared uploads). Shared video hosting/deletion requires a connected video storage workflow.


## V29 teaching-session workflow update
- A doubt now has its own Start session / Join explanation action.
- Live session notices in Class Pulse include a Join action that opens the matching doubt/session.
- The separate “Join as listener” control was removed from the teaching panel.
- Anonymous follow-up comments/questions are posted under the doubt.
- Ending a session marks it ended; deleting the original doubt preserves its session metadata in Saved explanations.
- The existing recorder is still a host-browser whiteboard recording. This build does **not** provide synchronized live audio/video or shared recording playback across participants; that requires WebRTC signaling/media infrastructure and persistent video storage. Voice-changing/effects are not implemented in this build.
