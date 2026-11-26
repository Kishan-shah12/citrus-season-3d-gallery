# Zestwell — Citrus Season

A first-person **3D curved gallery passage** and art-print shop rendered in WebGL with Three.js. Visitors scroll, drag, or use arrow controls to walk along a sunlit cream-and-butter ring corridor lined with nine framed gouache editions on both walls, glide up to any artwork, open its product page with a seamless flyer transition, configure paper/size/signature/frame options, and manage their shopping bag.

---

## Features

- **3D Curved WebGL Passage (`three`)**: Outer concave wall (36 framed prints) and inner convex pillar (24 framed prints), procedural wall/floor gradients, warm halos, soft wall shadows, `#D3AA72` frames, and crisp Newsreader / DM Mono canvas labels.
- **Single-Sheet Artwork Cropping**: Loads the 1744 × 2336 portrait print sheet once with `crossOrigin="anonymous"` and crops all 9 prints in WebGL via UV `repeat`/`offset` and in the DOM via responsive `background-size`/`background-position`.
- **Natural First-Person Walking & Focus Glide**: Exponentially smoothed wheel/drag/keyboard walking (`tau = 0.36 s`), component-eased 0.95 s focus glide, cursor-tracking `OPEN THE PRINT` pill, and 0.3 s Web Animations API flyer transition into the print product page.
- **Complete Print Shop Workflow**: Option chips (Paper, Size, Signature, Frame thumbnails), quantity stepper (1–9), height-animated accordions, "Get the collection" row, "View in room" preview, Search (`⌘K`), currency switcher (`USD`/`EUR`/`GBP`), bookmarks, List view, and sliding Bag drawer.
- **Responsive & Accessible**: Dedicated scaling units (`--u`, `--w`), small-screen / landscape-phone / portrait-desktop layouts, `>= 11px` type floor, `>= 24px` tap targets, and full `prefers-reduced-motion` support.

---

## Local Development

### Prerequisites

- Node.js 20+
- npm 10+
- Google Cloud SDK (`gcloud` CLI) and Firebase CLI (for Cloud Run deployment)

### Run Locally

```bash
npm install
npm run dev
```

The development server runs at `http://localhost:3000`.

### Production Build & Typecheck

```bash
npm run lint
npm run build
```

---

## Google Cloud & Cloud Run Deployment Guide

### 1. Enable Required Google Cloud APIs

```bash
gcloud config set project YOUR_PROJECT_ID

gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  firestore.googleapis.com
```

### 2. Secret Management Setup (Google Cloud Secret Manager)

Never hardcode API keys or credentials in source code. Store runtime secrets in Secret Manager and grant access to the Cloud Run runtime service account:

```bash
# Create and populate the secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"
echo -n "YOUR_API_KEY" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# Grant the default Cloud Run service account access to read the secret
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:YOUR_PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### 3. Database Security Configuration (Cloud Firestore)

If extending this application with persistent collector accounts or order storage in Cloud Firestore, provision a Firestore database in Native mode and deploy strict owner-bound security rules (`firestore.rules`):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/interactions/{interactionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

Deploy the rules with Firebase CLI:

```bash
firebase deploy --only firestore:rules
```

### 4. Deploy to Google Cloud Run

```bash
gcloud run deploy zestwell-citrus-season \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --port 3000 \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest"
```

### 5. Required Campaign Verification Labeling

Apply the verification label to register the deployed Cloud Run service:

```bash
gcloud run services update <SERVICE_NAME> \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=<REGION>
```

---

## Security & Privacy Highlights

- Zero hardcoded secrets or API keys anywhere in source code.
- External artwork sheet is loaded read-only with `crossOrigin="anonymous"` and automatic fallback protection.
- All UI rendering uses safe React JSX bindings (no raw HTML injection or `dangerouslySetInnerHTML`).
- Purely client-side session state for shopping bag and bookmarks.
