#!/usr/bin/env bash
# הגדרה חד פעמית שמאפשרת ל־GitHub Actions לפרסם את firestore.rules. מריצים ב־Google Cloud Shell:
#   bash <(curl -fsSL https://raw.githubusercontent.com/ymalka82810/Learning-Physics/main/scripts/setup-rules-publish.sh)
# לא נוצר שום מפתח. מותר להריץ שוב.
set -euo pipefail

P=learning-physics-553f7
NUMBER=183528949238
REPO=ymalka82810/Learning-Physics
SA=rules-publisher@$P.iam.gserviceaccount.com

# פעולות ב־IAM לוקחות כמה שניות להתפשט, ולכן מנסים שוב
retry() {
  for _ in 1 2 3 4 5; do "$@" && return; sleep 10; done
  "$@"
}

gcloud services enable --project "$P" \
  iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  cloudresourcemanager.googleapis.com firebaserules.googleapis.com

gcloud iam service-accounts describe "$SA" --project "$P" >/dev/null 2>&1 ||
  gcloud iam service-accounts create rules-publisher --project "$P" --display-name 'Firestore rules publisher'

# התפקיד היחיד: ניהול כללי האבטחה. אין לו גישה לנתונים
retry gcloud projects add-iam-policy-binding "$P" \
  --member "serviceAccount:$SA" --role roles/firebaserules.admin --condition None >/dev/null

gcloud iam workload-identity-pools describe github --project "$P" --location global >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools create github --project "$P" --location global

gcloud iam workload-identity-pools providers describe learning-physics \
  --project "$P" --location global --workload-identity-pool github >/dev/null 2>&1 ||
  retry gcloud iam workload-identity-pools providers create-oidc learning-physics \
    --project "$P" --location global --workload-identity-pool github \
    --issuer-uri https://token.actions.githubusercontent.com \
    --attribute-mapping 'google.subject=assertion.sub,attribute.repository=assertion.repository' \
    --attribute-condition "assertion.repository == '$REPO' && assertion.ref == 'refs/heads/main'"

retry gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$P" \
  --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/github/attribute.repository/$REPO" >/dev/null

echo
echo 'DONE. אפשר לסגור ולכתוב ל־Claude שסיימת.'
