import '@servicenow/sdk/global'
import { Record } from '@servicenow/sdk/core'

/**
 * Turns on Otto chat in the app. The app shell already includes the chat, but
 * hides it until a deployment channel links the experience to an assistant.
 */
Record({
    $id: Now.ID['otto-chat-channel'],
    table: 'sys_now_assist_deployment_channel',
    data: {
        active: true,
        // "ServiceNow Otto panel - Platform (default)"
        now_assist_deployment: '7bd9820f14475650f87711349c1171be',
        document_table: 'sys_aix_experience',
        // sys_id of the lux-console experience. It is derived from `basename`
        // in aiux.json, so update it here if that changes.
        document_id: '2ae8462dfef109d12abcd5de7fb11d24',
        experience: 'ai_native_chat',
    },
})
