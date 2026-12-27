#!/usr/bin/env bash
# הגדרה חד פעמית של הכתובת https://f-equals-ma.web.app ושל הפרסום אליה מ־GitHub Actions.
# מריצים ב־Google Cloud Shell, אחרי setup-rules-publish.sh:
#   bash <(curl -fsSL https://raw.githubusercontent.com/ymalka82810/Learning-Physics/main/scripts/setup-hosting-publish.sh)
# לא נוצר שום מפתח. מותר להריץ שוב.
set -euo pipefail

P=learning-physics-553f7
SITE=f-equals-ma
SA=rules-publisher@$P.iam.gserviceaccount.com

# פעולות ב־IAM ובהפעלת שירותים לוקחות כמה שניות להתפשט, ולכן מנסים שוב
retry() {
  for _ in 1 2 3 4 5; do "$@" && return; sleep 10; done
  "$@"
}

api() {
  curl -sS --fail-with-body -H "Authorization: Bearer $(gcloud auth print-access-token)" \
    -H "x-goog-user-project: $P" -H 'Content-Type: application/json' "$@"
}

gcloud services enable --project "$P" firebasehosting.googleapis.com identitytoolkit.googleapis.com

for role in roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer; do
  retry gcloud projects add-iam-policy-binding "$P" \
    --member "serviceAccount:$SA" --role "$role" --condition None >/dev/null
done

HOSTING=https://firebasehosting.googleapis.com/v1beta1/projects/$P/sites
if ! api "$HOSTING/$SITE" >/dev/null 2>&1; then
  if ! api -X POST "$HOSTING?siteId=$SITE" -d '{}'; then
    echo
    echo "לא הצלחתי ליצור את האתר $SITE. ייתכן שהשם תפוס. שלח ל־Claude את ההודעה שלמעלה."
    exit 1
  fi
fi

# שומרים רק את חמשת הפרסומים האחרונים, כדי שהאחסון לא יתמלא
retry api -X PATCH "$HOSTING/$SITE/channels/live?updateMask=retainedReleaseCount" \
  -d '{"retainedReleaseCount": 5}' >/dev/null

# מתירים כניסה עם גוגל מהכתובת החדשה
CONFIG=https://identitytoolkit.googleapis.com/admin/v2/projects/$P/config
domains=$(retry api "$CONFIG" | jq -c --arg d "$SITE.web.app" '{authorizedDomains: (.authorizedDomains + [$d] | unique)}')
api -X PATCH "$CONFIG?updateMask=authorizedDomains" -d "$domains" >/dev/null

echo
echo 'DONE. אפשר לסגור ולכתוב ל־Claude שסיימת.'
