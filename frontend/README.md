# Chuka Comrades — Next Gen frontend

React + Vite campus platform foundation. **Firebase Authentication** handles Google and email/password sign-in. A local PHP API verifies Firebase ID tokens and stores student account records in **XAMPP MySQL**. **Supabase Storage** is used for avatar images; student records can be migrated to Supabase later.

## Included in this milestone

- Google sign-in through Firebase Authentication.
- Email/password sign-up, sign-in and password reset through Firebase Authentication.
- One Firebase UID per account identity; Supabase Auth is no longer used by the frontend.
- Local student profile load/save through the PHP API using a verified Firebase ID token.
- Cloud avatar uploads to the `avatars` Supabase Storage bucket.
- Student account fields: full name, phone, registration number, course/programme, year of study, semester and WhatsApp number.
- MySQL schema for student details and Class Representative review requests.
- Events, Clubs & Societies, profile, My Tickets and Become an Organizer navigation for signed-in students.
- Google Apps Script-backed organizer applications, organization approval, event review, club follows and free-ticket issuance with QR passes.
- Firebase-authenticated PHP gateway between the browser and the Apps Script event service.
- Firebase Cloud Function to add the `role: authenticated` custom claim required by Supabase.
- One-time script to add that claim to existing Firebase users.

## Required configuration

1. Copy `.env.example` to `.env.local` inside `frontend/`.
2. Fill in the Firebase Web App values from Firebase Console → Project settings → Your apps.
3. Fill in the Supabase project URL and publishable key (or legacy anon key). **Never put a Supabase `service_role` key in the frontend.**
4. In Firebase Console → Authentication → Sign-in method, enable Google and Email/Password.
5. Add your local and production website domains to Firebase Authentication's authorized domains.
6. In Supabase Dashboard → Authentication → Third-Party Auth, add Firebase and enter the exact Firebase Project ID used by the frontend.
7. Import `database/xampp_student_accounts.sql` into the `chuka_next_gen` MySQL database in phpMyAdmin.
8. Run `database/001_profiles_and_avatars.sql` in Supabase for avatar storage. `database/002_student_contact_fields.sql` is for a later profile migration to Supabase.
9. From the project root, start the local API with `C:\xampp\php\php.exe -S 127.0.0.1:8000 -t backend/xampp-api`.
10. Configure and deploy the separate Apps Script event service by following [`docs/EVENTS-AND-CLUBS.md`](../docs/EVENTS-AND-CLUBS.md), then set its `/exec` URL in `backend/xampp-api/events-config.php`.

## Firebase custom claim setup

Supabase's Firebase integration requires Firebase ID tokens to include `role: "authenticated"` for avatar storage policies.

From the project root, after selecting the correct Firebase project:

```bash
firebase login
firebase use YOUR_FIREBASE_PROJECT_ID
firebase deploy --only functions
```

The included `functions/index.js` adds the claim to new accounts. Firebase Authentication user-created triggers require a billing-enabled Firebase/Google Cloud project for deployment/use in the usual Cloud Functions setup; check the Firebase console's current plan requirements before deploying.

For accounts that already existed before the function was deployed, run the one-time backfill script from the `functions/` directory after authenticating with Firebase Admin credentials:

```bash
npm install
node scripts/backfill-authenticated-role.js
```

After claims are assigned, users may need to sign out and back in (or refresh their ID token) before Supabase Storage accepts avatar uploads. Student profile reads and writes use the local PHP API and XAMPP MySQL instead.

## Run locally

```bash
cd frontend
npm install
npm run dev
```

Build and lint:

```bash
npm run build
npm run lint
```

## Database and access model

- `student_accounts.firebase_uid` is the Firebase UID. The PHP API verifies the ID token and derives the UID from its signed `sub` claim.
- `database/xampp_student_accounts.sql` creates the local MySQL table used by the app. `database/002_student_contact_fields.sql` is reserved for a later Supabase migration.
- `account_type` can be `student` or `class_rep`. Class Representative requests remain `pending`; the signup form does not grant representative permissions.
- Avatar files are stored under a folder named with the Firebase UID. The bucket is public for displaying profile images; insert/update/delete are restricted to the owner UID folder.

## Important migration note

The previous frontend used Firebase for Google sign-in and Supabase Auth for email/password accounts. This version moves email/password sign-in to Firebase so every login method has one identity provider. Existing Firebase Google accounts remain in Firebase. Existing users who only registered through the old Supabase email/password flow are **not automatically migrated**; do not delete the old Supabase Auth users until you have decided how to migrate or invite those users to create/reset a Firebase account.

## Next event system work

Paid checkout and M-Pesa reconciliation, ticket transfers, gate-scanner check-in, poster/document uploads to Drive, and broader community discussions remain future work. Free ticket registration is the only enabled ticket checkout in this first event release.

## Security notes

- The browser uses only Firebase web configuration and the Supabase publishable/anon key.
- Never commit `.env.local`, Firebase service-account JSON, or Supabase secret/service-role keys.
- The PHP API verifies Firebase ID tokens and uses the token UID for every MySQL read/write; the browser cannot choose another user's row.
- Class Representative is a requested account type. Its status remains `pending` until reviewed; it does not grant representative permissions automatically.
- The Chuka Student Portal link opens the university's official portal for registration-number/password login. Chuka Comrades does not collect or store the university portal password.
