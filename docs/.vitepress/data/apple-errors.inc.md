<!-- 由 npm run sync:errors 从 upstream.json 指定的公开源码快照生成。 -->
| 错误码 | 简体中文 | English |
| --- | --- | --- |
| `PROFILE_MISMATCH` | 客户端与服务器版本不匹配。请检查连接码并更新软件。 | This app and server use different protocols. Check the connection code and update the app. |
| `PROFILE_REQUIRED` | 服务器尚未确认协议版本，请重新连接。 | The server has not confirmed the protocol. Reconnect to try again. |
| `DIRECTORY_INVALID` | 设备目录不完整或已改变，请重新登录。 | The device directory is incomplete or has changed. Sign in again. |
| `DIRECTORY_LIMIT` | 设备目录超出限制，请联系空间管理员。 | The device directory is too large. Contact a space administrator. |
| `TRUST_STORE_FULL` | 设备记录已满。请在好友页管理未核验设备。 | Device storage is full. Manage unverified devices in Friends. |
| `TRUST_CHANGED` | 设备记录已改变，请核对后重试。 | Device records changed. Review them and try again. |
| `TRUST_SYNC_INVALID` | 无法验证设备记录，请检查当前账号和服务器。 | Device records could not be verified. Check your account and server. |
| `BUSY` | 服务当前繁忙，请稍后重试。 | The service is busy. Try again shortly. |
| `SAS_PEER_BUSY` | 对方正在进行设备核验，请稍后重新邀请。 | They are verifying a device. Try inviting them again later. |
| `CLIENT_V6_VERIFICATION` | 安全校验未通过，操作已停止。 | Security verification failed. The operation has stopped. |
| `DENIED` | 请求被拒绝，请检查当前身份与权限。 | Access denied. Check your identity and permissions. |
| `CLIENT_SAVED_LOGIN_DENIED` | 未能自动登录。请检查账号是否已在其他设备登录，确认后再手动登录。 | Automatic sign-in failed. Check whether this account is active on another device before signing in manually. |
| `LOGIN_EXPIRED` | 登录已过期，请重新登录。 | Your session has expired. Please sign in again. |
| `CONFLICT` | 状态已变化，请刷新后重试。 | The state changed. Refresh and try again. |
| `NOT_FOUND` | 未找到请求的记录。 | The requested record was not found. |
| `INVALID` | 请求无效，请检查输入。 | The request was invalid. Check your input. |
| `CLIENT_AVATAR_INVALID` | 无法读取头像。请选择一张完整的 JPEG、PNG 或 HEIC 静态图片。 | Cannot read this avatar. Choose a single, complete JPEG, PNG, or HEIC image. |
| `CLIENT_AVATAR_TOO_LARGE` | 请选择小于 5 MB 的图片。 | Choose an image smaller than 5 MB. |
| `CLIENT_AVATAR_DIMENSIONS` | 图片边长不能超过 8192 像素，总像素不能超过 3200 万。 | Choose an image up to 8,192 pixels per side and 32 megapixels in total. |
| `RESERVED_NICKNAME` | 此昵称含有保留称谓或链接，请换一个昵称。 | This nickname contains a reserved title or a link. Choose another nickname. |
| `MAINTENANCE` | 服务器正在维护。 | The server is under maintenance. |
| `REGISTRATION_PENDING` | 申请正在等待管理员批准。 | Your application is waiting for administrator approval. |
| `REGISTRATION_REJECTED` | 申请已被拒绝或删除，请重新申请。 | Your application was rejected or deleted. Submit a new request. |
| `CLIENT_BACKUP_SAVE_FAILED` | 离线备份未保存。请检查文件夹权限和剩余空间，再重新选择保存位置。 | Couldn’t save the offline backup. Check folder permissions and free space, then choose the folders again. |
| `CLIENT_BACKUP_CONFIRMATION_FAILED` | 无法确认两份备份文件完整且匹配。请重新生成并校验备份。 | Couldn’t verify that both backup files are complete and match. Create and verify a new backup. |
| `CLIENT_ACTIVATION_REQUIRED` | 本机保留了这个账号的首次注册申请。请返回登录页，点“查看进度”。获批后，点“激活并登录”。 | Your original registration is on this device. Return to sign-in and choose “Check Status”. Once approved, choose “Activate and sign in”. |
| `CLIENT_APPLICATION_NOT_RECEIVED` | 服务器未查到这份申请。请核对信息，再用原设备提交。 | The server has no record of this application. Review the details and submit it again on the original device. |
| `IDENTITY_BLACKLISTED` | 此账号或设备已被永久撤销，恢复文件不能解除封禁。 | This account or device is permanently revoked. A recovery file cannot remove a ban. |
| `CLIENT_AUTHORIZATION_STALE` | 授权状态缺失或已过期，请重新验证。 | Authorization is missing or expired. Verify again. |
| `DEVICE_IDENTITY_REQUIRED` | 请先完成身份设置。已有账号身份可通过设备配对或恢复文件和密码恢复。 | Complete identity setup. For an existing identity, pair with another device or use your recovery file and password. |
| `CLIENT_IDENTITY_CHANGED` | 身份信息与已核验的记录不符，请重新核对。 | The identity does not match the verified record. Check it again. |
| `CLIENT_PICKUP_EXPIRED` | 这份证书已无法领取。请放弃领取，再用原设备核对并撤销未完成配对的设备，之后重新配对。 | This certificate is no longer available. Discard the pickup, then use the original device to check and revoke the unfinished pairing before starting again. |
| `CLIENT_PICKUP_PENDING` | 请先在登录页完成或清理上次配对，再授权新设备。 | Complete or clear your previous pairing on the sign-in screen before pairing another device. |
| `CLIENT_IDENTITY_EXPIRED` | 本次核验已过期，请重新开始。 | This verification has expired. Start again. |
| `CLIENT_VERIFICATION_MISMATCH` | 数字不一致，已停止本次核验。请暂停敏感交流，通过独立可信的渠道联系对方。 | The numbers differ. Verification stopped. Pause sensitive conversations and contact the other person through a separate trusted channel. |
| `CLIENT_VERIFICATION_ENDED` | 本次核验已结束。如需核验，请重新发起。 | This verification has ended. Start a new one to try again. |
| `CLIENT_UNEXPECTED` | 操作未完成，请稍后重试 | Something went wrong. Please try again. |
| `CLIENT_UNKNOWN_SERVER_ERROR` | 服务器返回了未识别的错误，请稍后重试 | The server returned an unrecognized error. Please try again. |
| `CLIENT_ADMIN_EXPIRED` | 本次管理确认已过期。请刷新后重新发起。 | This confirmation expired. Refresh and start again. |
| `CLIENT_ADMIN_TARGET_CHANGED` | 管理对象已变化。请刷新后重新核对。 | The item you reviewed changed. Refresh and check it again. |
| `CLIENT_ADMIN_RESULT_UNCERTAIN` | 无法确认操作结果。请先刷新核对，避免重复操作。 | The result is uncertain. Refresh and check before trying again. |
| `CLIENT_ADMIN_BAN_DENIED` | 服务器拒绝封禁。请核对管理权限，并确认仍有可用的管理员。 | The server declined the ban. Check your permissions and make sure an administrator will still have access. |
| `CLIENT_ACCOUNT_DELETION_UNAVAILABLE` | 这个站点暂不支持删除账号，请联系站点管理员。 | This server does not support account deletion yet. Contact its administrator. |
| `LAST_ADMIN` | 无法删除站点最后一个可用的管理员账号。 | The server must keep at least one active administrator account. |
| `CLIENT_ACCOUNT_DELETION_UNCERTAIN` | 未收到删除确认。请先核对账号状态，再决定是否重试。 | Deletion was not confirmed. Check your account status before trying again. |
| `CLIENT_INVALID_RESPONSE` | 服务器没有返回有效响应 | The server returned an invalid response. |
| `CLIENT_HTTP_FAILURE` | 请求未完成，请稍后重试 | The request could not be completed. Please try again. |
| `CLIENT_NETWORK_UNAVAILABLE` | 网络不可用，请检查网络连接 | You are offline. Check your internet connection. |
| `CLIENT_NETWORK_TIMEOUT` | 连接超时，请稍后重试 | The connection timed out. Please try again. |
| `NETWORK_TIME_REQUIRED` | 请先通过系统时间校验，再登录或授权设备。 | Verify your system time before signing in or approving a device. |
| `CLIENT_NETWORK_FAILURE` | 网络连接中断，请稍后重试 | The network connection failed. Please try again. |
| `CLIENT_INVALID_SERVER_ADDRESS` | 请输入有效的服务器连接码。 | Enter a valid server invitation. |
| `CLIENT_INVALID_SERVER_CONFIGURATION` | 服务器返回的配置无效，请核对连接码。 | The server returned an invalid configuration. Check the invitation. |
| `CLIENT_SERVER_CONFIGURATION_CHANGED` | 服务器身份与已保存的记录不符，或配置代次已回退。请联系管理员核对。 | The server identity differs from the saved identity or its configuration generation went backwards. Check with the administrator. |
| `CLIENT_LOCAL_UNLOCK_FAILED` | 本机身份验证未完成，或无法读取本机钥匙串。请解锁设备后重试。 | Local authentication or Keychain access failed. Unlock this device and try again. |
| `CLIENT_LOGIN_INCOMPLETE` | 本次登录未完成或已失效，请重新认证 | Sign-in did not complete or has expired. Please sign in again. |
| `CLIENT_QR_GENERATION_FAILED` | 无法生成二维码，请重试 | The QR code could not be generated. Please try again. |
| `CLIENT_SECURE_TRANSPORT_MISSING` | 客户端缺少必需的安全传输支持 | Required secure transport support is missing from this client. |
| `CLIENT_MICROPHONE_PERMISSION_REQUIRED` | 请在系统设置中允许 Chirp 使用麦克风，才能开麦或测试。只收听无需此权限。 | Allow Chirp to use the microphone in Settings to speak or run a test. You can still listen without access. |
| `CLIENT_MICROPHONE_UPDATE_FAILED` | 无法切换麦克风状态，请重试。 | The microphone state could not be changed. Try again. |
| `CLIENT_AUDIO_CONTROL_UNAVAILABLE` | 当前设备暂不支持音频控制。 | Audio controls are unavailable on this device. |
| `CLIENT_AUDIO_CONTROL_BUSY` | 音频操作尚未完成，请稍后重试。 | Wait for the current audio operation to finish. |
| `CLIENT_AUDIO_DEVICE_CHANGE_FAILED` | 无法切换音频设备，请检查设备连接。 | Could not change the audio device. Check its connection. |
| `CLIENT_MICROPHONE_TEST_FAILED` | 麦克风测试未完成，请停止后重试。 | The microphone test could not finish. Stop it and try again. |
| `CLIENT_AUDIO_TAKEN_OVER` | 其他应用占用了音频，已自动离开房间。你可以手动重新加入。 | Another app took over audio, so you left the room. Rejoin when you're ready. |
| `CLIENT_MICROPHONE_ENCRYPTOR_NOT_READY` | 麦克风加密器未就绪 | The microphone encryptor is not ready. |
| `CLIENT_REMOTE_TRACK_UNENCRYPTED` | 已拒绝未端到端加密的音轨 | An audio track without end-to-end encryption was rejected. |
| `CLIENT_VOICE_DISCONNECTED` | 语音连接已断开，请重新加入 | The voice connection was lost. Please rejoin. |
| `CLIENT_VOICE_CONNECTION_FAILED` | 无法建立语音连接，请稍后重新加入 | The voice connection could not be established. Please try joining again. |
| `CLIENT_AUDIO_ENCRYPTION_FAILED` | 音频加密组件失败，请重新加入 | The audio encryption component failed. Please rejoin. |
| `CLIENT_AUDIO_ENCRYPTION_UNKNOWN` | 无法确认音频加密状态，请重新加入 | Audio encryption could not be verified. Please rejoin. |
| `CLIENT_APPLE_AUDIO_UNAVAILABLE` | 当前音频策略不允许 Apple 系统处理，请选择 WebRTC 回声消除＋RNNoise | Apple audio processing is unavailable with the current audio policy. Select WebRTC echo cancellation + RNNoise. |
| `CLIENT_AUDIO_PRESET_UNCONFIRMED` | 未能确认所选音频预设已生效，请重试或选择另一预设。 | The audio preset could not be verified. Try again or choose another preset. |
| `CLIENT_NOISE_INITIALIZATION_FAILED` | RNNoise 降噪初始化失败，已停止发送麦克风声音 | RNNoise could not be initialized. Microphone transmission has stopped. |
| `CLIENT_NOISE_FORMAT_INVALID` | RNNoise 音频格式异常，已停止发送麦克风声音，请重新加入房间 | RNNoise received an unsupported audio format. Microphone transmission has stopped; please rejoin. |
| `CLIENT_NOISE_PROCESSING_FAILED` | RNNoise 音频处理失败，已停止发送麦克风声音，请重新加入房间 | RNNoise could not process audio. Microphone transmission has stopped; please rejoin. |
| `CLIENT_AUDIO_PROCESSING_FAILED` | 麦克风音频处理失败，已停止发送声音，请重新加入房间 | Microphone audio processing failed. Transmission has stopped; please rejoin the room. |
| `CLIENT_GROUP_STATE_CHANGED` | 安全群组状态已变化，请重新加入 | The secure group has changed. Please rejoin. |
| `CLIENT_GROUP_UNAVAILABLE` | 群组协调服务暂时不可用，已停止语音 | Secure group coordination is unavailable. Voice transmission has stopped. |
| `CLIENT_GROUP_IDENTITY_INVALID` | 安全群组身份或客户端签名验证失败 | The secure group identity or client signature could not be verified. |
| `CLIENT_GROUP_LEASE_EXPIRED` | 安全连接授权已到期，已停止语音，请重新加入 | Secure connection authorization has expired. Voice transmission has stopped; please rejoin. |
| `CLIENT_INVALID_MEDIA_LEASE` | 服务器返回的媒体授权期限无效 | The server returned an invalid media authorization lifetime. |
| `CLIENT_CHAT_TEXT_TOO_LONG` | 这次输入超过了 4096 字节，已保留原草稿。请修改后再发送。 | That edit exceeded the 4096-byte limit. Your previous draft is unchanged. Edit it before sending. |
| `CLIENT_CHAT_NOT_READY` | 安全连接未就绪或消息内容无效 | The secure connection is not ready or the message is invalid. |
| `CLIENT_RECIPIENTS_CHANGED` | 接收人已变化，未发送。请核对接收人后重新发送。 | The recipients changed. Nothing was sent. Check the recipients before sending again. |
| `CLIENT_CHAT_SEND_FAILED` | 无法确认发送结果。请先核对接收人和送达情况，再决定是否重发。 | Could not confirm sending. Check the recipients and whether they received the message before resending. |
| `ATTACHMENT_INVALID` | 附件信息、格式或完整性校验失败。 | The attachment format or integrity check is invalid. |
| `ATTACHMENT_UNAVAILABLE` | 附件已失效，或不属于本次入房。 | This attachment expired or belongs to another room visit. |
| `ATTACHMENT_TOO_LARGE` | 所选文件超过 100 MiB。请选择 100 MiB 以内的文件。 | This file exceeds the 100 MiB limit. Choose a file of 100 MiB or less. |
| `ATTACHMENT_QUOTA` | 附件存储配额已达上限。 | The attachment storage limit was reached. |
| `ATTACHMENT_CONFLICT` | 附件上传状态已改变，请重新发送。 | The upload state changed. Please send the attachment again. |
| `ATTACHMENT_PENDING` | 附件尚未上传完成。 | The attachment is still uploading. |
| `ATTACHMENT_CANCELLED` | 发送方已取消此附件。 | The sender cancelled this attachment. |
| `ATTACHMENT_EXPIRED` | 附件已过期，请让发送方重新选择文件发送。 | This attachment expired. Ask the sender to select and send the file again. |
| `ATTACHMENT_INTEGRITY` | 附件完整性校验失败，无法继续传输或打开。 | Attachment integrity verification failed. Transfer and opening are blocked. |
| `ATTACHMENT_BUSY` | 附件传输繁忙，请稍后重试。 | Attachment transfers are busy. Try again shortly. |
| `CLIENT_ATTACHMENT_CACHE_FAILED` | 附件缓存无法读写或清理，请检查可用空间。 | Attachment storage could not be accessed or cleared. Check available disk space. |
| `CLIENT_ATTACHMENT_MISSED_QUOTA` | 本机附件额度已满，未接收这份附件。额度恢复后，请对方重新发送。 | This device reached its attachment limit and missed a file. Ask the sender to resend it once space is available. |
| `CLIENT_ATTACHMENT_MISSED_CACHE` | 本机缓存不可用，未接收这份附件。缓存恢复后，请对方重新发送。 | This device could not save an incoming attachment. Ask the sender to resend it once the cache is available. |
| `CLIENT_ATTACHMENT_TRANSFER_FAILED` | 附件处理或传输失败，请重试。 | The attachment could not be processed or transferred. Please try again. |
| `ROOM_FULL` | 房间已满，最多可容纳 10 人 | This room is full. It holds up to 10 people. |
| `CLIENT_JOIN_ENDED` | 本次入房申请已结束。请重新申请，或联系管理员确认权限。 | This join request has ended. Try joining again or ask an administrator about access. |
| `INTERNAL` | 服务暂时出现错误，请稍后重试 | The service encountered an error. Please try again later. |
