#!/usr/bin/env bash
# Prepares a pre-authenticated ServiceNow SDK session in this cloud environment.
# The agent proxy injects Basic auth on every request to the instance, so we
# open a session with curl and hand the cookie + user token to the SDK.
# Usage: source scripts/sn-session.sh
SN_SDK_INSTANCE_URL="${SN_SDK_INSTANCE_URL:-https://deloittedemosam.service-now.com}"
_jar="$(mktemp)"
_hdr="$(mktemp)"
curl -sS -c "$_jar" -b "$_jar" -o /dev/null "$SN_SDK_INSTANCE_URL/api/now/table/sys_user?sysparm_limit=1&sysparm_fields=sys_id"
curl -sS -c "$_jar" -b "$_jar" -X POST -o /dev/null -D "$_hdr" "$SN_SDK_INSTANCE_URL/angular.do?sysparm_type=get_user"
SN_SDK_SESSION_TOKEN="$(grep -i '^x-usertoken-response:' "$_hdr" | awk '{print $2}' | tr -d '\r')"
SN_SDK_SESSION_COOKIE="$(sed -n "s/^#HttpOnly_//; /^#/d; p" "$_jar" | awk 'NF==7 {printf "%s%s=%s", (n++?"; ":""), $6, $7}')"
rm -f "$_jar" "$_hdr"
export SN_SDK_INSTANCE_URL SN_SDK_SESSION_TOKEN SN_SDK_SESSION_COOKIE
export NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1
if [ -n "$SN_SDK_SESSION_TOKEN" ]; then echo "[sn-session] session ready for $SN_SDK_INSTANCE_URL"; else echo "[sn-session] ERROR: no user token received" >&2; fi
