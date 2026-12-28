// DVGO v4.0 · B02 v3.1（方案 B 轻安全壳精简版）全站真原地登录浮窗、服务商申请邮箱专属核验与 you.html 轻量「登录与安全」
// 100% 复用 base.css (.scrim/.layer--modal/.layer-x/.layer-back/.input-group/.layer--menu/.menu-item/.field-err/.chk/.fields/.field/.btn) 与 DV.ui.* / DVToast
(function () {
  if (window.DVAuth) return;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ic = (n, c = 'ic') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

  const GOOGLE_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c1-2.9 3.7-4.9 6.8-4.9z"/></svg>`;
  const FB_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1877F2" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.69.24 2.69.24v2.97h-1.52c-1.49 0-1.95.93-1.95 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"/></svg>`;

  const DIALS = [
    { dial: '+86', zh: '中国内地', hant: '中國大陸', en: 'China Mainland', ja: '中国本土', fr: 'Chine', sms: true, strip0: false, min: 11, max: 11 },
    { dial: '+852', zh: '中国香港', hant: '中國香港', en: 'Hong Kong', ja: '香港', fr: 'Hong Kong', sms: true, strip0: false, min: 8, max: 8 },
    { dial: '+853', zh: '中国澳门', hant: '中國澳門', en: 'Macau', ja: 'マカオ', fr: 'Macao', sms: true, strip0: false, min: 8, max: 8 },
    { dial: '+1', zh: '美国 / 加拿大', hant: '美國／加拿大', en: 'US / Canada', ja: 'アメリカ・カナダ', fr: 'États-Unis / Canada', sms: true, strip0: false, min: 10, max: 10 },
    { dial: '+44', zh: '英国', hant: '英國', en: 'United Kingdom', ja: 'イギリス', fr: 'Royaume-Uni', sms: true, strip0: true, min: 10, max: 10 },
    { dial: '+81', zh: '日本', hant: '日本', en: 'Japan', ja: '日本', fr: 'Japon', sms: true, strip0: true, min: 10, max: 10 },
    { dial: '+65', zh: '新加坡', hant: '新加坡', en: 'Singapore', ja: 'シンガポール', fr: 'Singapour', sms: true, strip0: false, min: 8, max: 8 },
    { dial: '+61', zh: '澳大利亚', hant: '澳洲', en: 'Australia', ja: 'オーストラリア', fr: 'Australie', sms: true, strip0: true, min: 9, max: 9 },
    { dial: '+33', zh: '法国', hant: '法國', en: 'France', ja: 'フランス', fr: 'France', sms: true, strip0: true, min: 9, max: 9 },
    { dial: '+49', zh: '德国', hant: '德國', en: 'Germany', ja: 'ドイツ', fr: 'Allemagne', sms: true, strip0: true, min: 10, max: 11 },
    { dial: '+82', zh: '韩国', hant: '南韓', en: 'South Korea', ja: '韓国', fr: 'Corée du Sud', sms: true, strip0: true, min: 9, max: 10 },
    { dial: '+39', zh: '意大利', hant: '義大利', en: 'Italy', ja: 'イタリア', fr: 'Italie', sms: false, strip0: false, min: 8, max: 12 },
    { dial: '+34', zh: '西班牙', hant: '西班牙', en: 'Spain', ja: 'スペイン', fr: 'Espagne', sms: false, strip0: false, min: 9, max: 9 },
    { dial: '+55', zh: '巴西', hant: '巴西', en: 'Brazil', ja: 'ブラジル', fr: 'Brésil', sms: false, strip0: false, min: 10, max: 11 }
  ];

  const COPY = {
    zh: {
      t_entry: '登录或注册', t_sup: '登录服务商工作台', sub_sup: '请使用企业入驻申请邮箱验证登录',
      t_expired: '登录已过期', sub_expired: '重新登录后即可继续刚才的操作',
      g_rfq_t: '登录以发送询价', g_rfq_s: '已选服务商与备注已自动保留',
      g_book_t: '登录以继续预订', g_book_s: '已选日期与填写信息已自动保留',
      g_newtrip_t: '登录以继续创建行程', g_newtrip_s: '当前已达游客 2 个行程上限，登录后草稿自动保存',
      g_share_t: '登录以分享行程', g_share_s: '登录后即可生成只读链接或随时停止分享',
      g_order_t: '登录以查看订单与询价单', g_order_s: '同步你的全部行程、报价进度与订单',
      last_used: '上次使用', or: '或', ph_id: '输入邮箱或手机号', ph_sup_email: '输入企业入驻申请邮箱',
      btn_continue: '继续', btn_cancel: '取消', btn_save: '保存', back: '返回', close: '关闭',
      sending: '发送中…', verifying: '验证中…', signing_in: '登录中…', resetting: '重置中…', saving: '保存中…', connecting: '授权中…',
      sms_unsup: '当前暂不支持该区号短信，请改用邮箱验证码', sms_email_only: '仅邮箱', ph_cc: '搜索国家或区号',
      err_id: '请输入有效的邮箱地址或手机号', err_sup_email: '请输入服务商入驻申请邮箱', err_email: '请输入有效的邮箱地址',
      legal_prefix: '继续即表示同意', terms: '服务条款', and: '与', privacy: '隐私政策',
      rateday_err: '24 小时内验证码发送次数已达上限', rateday_escape: '已设密码？改用密码登录',
      rate60_err: '发送过于频繁，请稍后再试', net_err: '网络超时，已填内容均已保留，请重试', retry: '重试',
      t_otp: '输入验证码', otp_sent: '已发送 6 位验证码至', otp_hint: '10 分钟内有效，没收到请查看垃圾箱',
      err_otp: '验证码不正确或已过期，请核对或重新发送', err_otp_5: '错误次数过多，该验证码已失效，请重新发送',
      sms_fail: '短信发送失败，请改用邮箱验证码继续', sms_fb: '改用邮箱', resend: '重新发送', use_pwd: '改用密码登录', use_code: '改用验证码登录',
      t_pwd: '输入密码', ph_pwd: '输入密码', show: '显示', hide: '隐藏', err_pwd: '请输入密码', forgot: '忘记密码？',
      err_pwd_neutral: '登录未成功，请核对密码或改用验证码登录 / 重置密码',
      err_pwd_lock: '密码错误次数过多，请 15 分钟后重试，或改用验证码登录 / 重置密码',
      t_forgot: '重置密码', forgot_sub: '输入 6 位验证码并设置新密码', forgot_neutral: '若该账号已注册，我们已发送 6 位验证码',
      ph_code6: '6 位验证码', err_code6: '请输入 6 位数字验证码', ph_newpwd: '设置新密码',
      rule_len: '8–64 位，不含首尾空格', rule_mix: '含字母和数字，允许常见标点', err_newpwd: '请设置符合规则的新密码',
      btn_reset: '重置并登录',
      t_link: '确认关联已有账号', link_unver: '该邮箱尚未验证，请用邮箱验证码确认本人；关联后将清除旧密码并退出旧设备。',
      send_code: '获取验证码', btn_link_ok: '验证并关联', use_pwd_confirm: '改用原密码确认', use_code_confirm: '改用邮箱验证码确认',
      t_cap: '完成安全验证', cap_sub: '为保护账号安全，请点击下方完成确认后继续', cap_idle: '点击确认你不是机器人', cap_checking: '正在进行安全验证…', cap_ok: '已通过安全验证', cap_badge: '安全验证', cap_err: '请先完成上方安全验证', cap_timeout: '安全验证加载超时，请重试', cap_reload: '重新加载',
      t_sso_em: '补充联系邮箱', sso_em_sub: 'Facebook 未返回邮箱，验证一次邮箱即可接收报价、确认单与退款通知', err_fb_dup: '该邮箱已绑定另一个 Facebook 账号，请更换其他邮箱',
      t_nosup: '该邮箱未关联已开通的服务商企业', sub_nosup: '请核对入驻申请时填写的企业邮箱，或先以个人买家身份继续。', btn_try_sup: '换用申请邮箱登录', btn_stay_home: '留在需求方首页',
      t_sup_reenter: '重新进入服务商工作台', sub_sup_reenter: '你的企业申请邮箱已验证，无需重复收码，点击下方按钮立即进入。', btn_reenter_sup: '重新进入服务商工作台',
      sup_switch_warn: '当前已登录个人账号 {m}，继续将切换当前浏览器登录账号',
      t_blocked: '该账号当前无法使用', sub_blocked: '如有疑问请联系客服（1 个工作日内邮件回复）。',
      btn_support: '联系客服', btn_switch_acct: '换其他账号',
      sec_h2: '登录与安全', sec_email: '主邮箱', sec_phone: '手机号', sec_pwd: '登录密码',
      st_verified: '已验证', st_unverified: '待验证', st_unbound: '未绑定', st_set: '已设置', st_nopwd: '未设置', st_linked: '已关联', st_unlinked: '未关联',
      sup_badge: '服务商登录邮箱',
      sec_foot_prefix: '如需更换已验证邮箱、手机号或第三方账号，请', sec_foot_cta: '联系客服办理',
      btn_verify: '验证', btn_bind: '绑定', btn_set: '设置', btn_edit: '修改',
      em_verify_t: '验证当前主邮箱', em_verify_sub: '验证后将清空历史未验证期密码并退出旧设备。',
      em_bind_t: '绑定主邮箱', em_bind_sub: '绑定后用于接收报价单、行程确认单与安全提醒。',
      err_taken_em: '该邮箱已绑定其他账号，请更换未注册邮箱',
      pwd_guide_t: '请先绑定邮箱', pwd_guide_sub: '绑定主邮箱后才能在忘记密码时接收验证码找回。', btn_go_bind_em: '去绑定邮箱',
      pwd_set_t: '首次设置密码', pwd_set_sub: '设置 8–64 位密码后可用于邮箱或手机号密码登录。',
      pwd_chg_t: '修改登录密码', pwd_chg_sub: '保存后其他已登录设备（含服务商工作台）将自动退出。',
      lbl_cur_pwd: '当前密码', lbl_new_pwd: '新密码', forgot_cur_pwd: '忘记当前密码？改用验证码重设', back_cur_pwd: '改回输入当前密码',
      err_same_pwd: '新密码不能与当前密码相同', btn_save_pwd: '保存密码', btn_confirm_bind: '确认绑定'
    },
    en: {
      t_entry: 'Sign in or create account', t_sup: 'Sign in to Supplier Workspace', sub_sup: 'Use your registered supplier application email',
      t_expired: 'Session expired', sub_expired: 'Sign in again to continue where you left off',
      g_rfq_t: 'Sign in to send inquiry', g_rfq_s: 'Your selected suppliers and notes are saved',
      g_book_t: 'Sign in to continue booking', g_book_s: 'Your dates and details are saved',
      g_newtrip_t: 'Sign in to create more trips', g_newtrip_s: 'Guest limit of 2 trips reached — your draft is saved',
      g_share_t: 'Sign in to share this trip', g_share_s: 'Create a view-only link or stop sharing anytime',
      g_order_t: 'Sign in to view orders & quotes', g_order_s: 'Sync all your trips, quotes and bookings',
      last_used: 'Last used', or: 'or', ph_id: 'Email or phone number', ph_sup_email: 'Supplier application email',
      btn_continue: 'Continue', btn_cancel: 'Cancel', btn_save: 'Save', back: 'Back', close: 'Close',
      sending: 'Sending…', verifying: 'Verifying…', signing_in: 'Signing in…', resetting: 'Resetting…', saving: 'Saving…', connecting: 'Connecting…',
      sms_unsup: 'SMS isn’t available for this code yet. Please use email instead.', sms_email_only: 'Email only', ph_cc: 'Search country or dial code',
      err_id: 'Enter a valid email or phone number', err_sup_email: 'Enter your supplier application email', err_email: 'Enter a valid email address',
      legal_prefix: 'By continuing, you agree to the', terms: 'Terms', and: 'and', privacy: 'Privacy Policy',
      rateday_err: 'Daily verification code limit reached.', rateday_escape: 'Have a password? Sign in with password',
      rate60_err: 'Please wait before requesting another code', net_err: 'Request timed out. Your input is saved — please retry.', retry: 'Retry',
      t_otp: 'Enter verification code', otp_sent: 'We sent a 6-digit code to', otp_hint: 'Valid for 10 minutes · Check your spam folder',
      err_otp: 'Code is incorrect or expired. Try again or resend.', err_otp_5: 'Too many incorrect attempts. This code has expired — please resend.',
      sms_fail: 'SMS failed to send. Please use email instead.', sms_fb: 'Use email instead', resend: 'Resend code', use_pwd: 'Sign in with password', use_code: 'Sign in with code',
      t_pwd: 'Enter password', ph_pwd: 'Password', show: 'Show', hide: 'Hide', err_pwd: 'Enter your password', forgot: 'Forgot password?',
      err_pwd_neutral: 'Unable to sign in. Check your password, use a code, or reset it.',
      err_pwd_lock: 'Too many attempts. Try again in 15 minutes, use a code, or reset your password.',
      t_forgot: 'Reset password', forgot_sub: 'Enter the 6-digit code and choose a new password', forgot_neutral: 'If this account exists, we’ve sent a 6-digit code.',
      ph_code6: '6-digit code', err_code6: 'Enter the 6-digit code', ph_newpwd: 'New password',
      rule_len: '8–64 chars, no outer spaces', rule_mix: 'Letters & numbers, symbols allowed', err_newpwd: 'Choose a password that meets both rules',
      btn_reset: 'Reset and sign in',
      t_link: 'Confirm account link', link_unver: 'This email is unverified. Verify by code to clear any old password and sign out old devices.',
      send_code: 'Send code', btn_link_ok: 'Verify & link', use_pwd_confirm: 'Confirm with password', use_code_confirm: 'Confirm with email code',
      t_cap: 'Security check', cap_sub: 'Quick check to protect your account before sending a code', cap_idle: 'Verify you are human', cap_checking: 'Verifying…', cap_ok: 'Verified', cap_badge: 'Security check', cap_err: 'Please complete the security check above', cap_timeout: 'Security check timed out — please retry', cap_reload: 'Reload',
      t_sso_em: 'Add contact email', sso_em_sub: 'Facebook didn’t share an email. Verify one to receive quotes and receipts.', err_fb_dup: 'This email is already linked to another Facebook account. Use another email.',
      t_nosup: 'This email isn’t linked to an active supplier account', sub_nosup: 'Check your supplier application email, or continue on DVGO as a buyer.', btn_try_sup: 'Try another email', btn_stay_home: 'Stay on DVGO',
      t_sup_reenter: 'Re-enter Supplier Workspace', sub_sup_reenter: 'Your supplier email is already verified — no new code needed.', btn_reenter_sup: 'Re-enter Supplier Workspace',
      sup_switch_warn: 'Signed in as {m}. Continuing will switch the account in this browser.',
      t_blocked: 'This account is currently unavailable', sub_blocked: 'Contact support for help (email reply within 1 business day).',
      btn_support: 'Contact support', btn_switch_acct: 'Use another account',
      sec_h2: 'Sign-in & security', sec_email: 'Primary email', sec_phone: 'Phone number', sec_pwd: 'Password',
      st_verified: 'Verified', st_unverified: 'Unverified', st_unbound: 'Not linked', st_set: 'Set', st_nopwd: 'Not set', st_linked: 'Connected', st_unlinked: 'Not connected',
      sup_badge: 'Supplier login email',
      sec_foot_prefix: 'To change a verified email, phone number or connected account, ', sec_foot_cta: 'contact support',
      btn_verify: 'Verify', btn_bind: 'Link', btn_set: 'Set', btn_edit: 'Change',
      em_verify_t: 'Verify primary email', em_verify_sub: 'Verifying clears any old unverified password and signs out other devices.',
      em_bind_t: 'Link primary email', em_bind_sub: 'Used for quotes, booking confirmations and security alerts.',
      err_taken_em: 'This email is already linked to another account',
      pwd_guide_t: 'Add an email first', pwd_guide_sub: 'Add a primary email so you can recover your password if needed.', btn_go_bind_em: 'Link email',
      pwd_set_t: 'Set password', pwd_set_sub: 'Choose an 8–64 character password for sign-in.',
      pwd_chg_t: 'Change password', pwd_chg_sub: 'Other devices (including Supplier Workspace) will sign out.',
      lbl_cur_pwd: 'Current password', lbl_new_pwd: 'New password', forgot_cur_pwd: 'Forgot current password? Use a code', back_cur_pwd: 'Use current password instead',
      err_same_pwd: 'New password must differ from current password', btn_save_pwd: 'Save password', btn_confirm_bind: 'Link'
    }
  };
  COPY['zh-Hant'] = { ...COPY.zh, t_entry: '登入或註冊', t_sup: '登入服務商工作台', sub_sup: '請使用企業入駐申請信箱驗證登入', t_expired: '登入已過期', btn_continue: '繼續', btn_cancel: '取消', btn_save: '儲存', legal_prefix: '繼續即表示同意', terms: '服務條款', and: '與', privacy: '隱私權政策', sms_unsup: '目前暫不支援此國碼簡訊，請改用信箱驗證碼', sms_email_only: '僅信箱', sec_h2: '登入與安全', sec_email: '主信箱', st_verified: '已驗證', st_unverified: '待驗證', st_unbound: '未綁定', st_set: '已設定', st_nopwd: '未設定', st_linked: '已連結', st_unlinked: '未連結', sup_badge: '服務商登入信箱', sec_foot_prefix: '如需更換已驗證信箱、手機號碼或第三方帳號，請', sec_foot_cta: '聯繫客服辦理' };
  COPY.ja = { ...COPY.en, t_entry: 'ログインまたは登録', t_sup: 'サプライヤー管理画面にログイン', sub_sup: '加盟申請時のメールアドレスで認証してください', t_expired: 'セッションの有効期限が切れました', btn_continue: '続ける', btn_cancel: 'キャンセル', btn_save: '保存', last_used: '前回利用', legal_prefix: '続行すると同意したことになります：', terms: '利用規約', and: '・', privacy: 'プライバシーポリシー', sec_h2: 'ログインとセキュリティ', st_verified: '認証済み', st_unbound: '未登録', st_set: '設定済み', st_nopwd: '未設定', st_linked: '連携済み', st_unlinked: '未連携', sup_badge: 'サプライヤー用メール', sec_foot_prefix: '認証済みメール・電話番号・連携アカウントの変更は', sec_foot_cta: 'サポートへご連絡ください' };
  COPY.fr = { ...COPY.en, t_entry: 'Connexion ou inscription', t_sup: 'Connexion à l’espace partenaire', sub_sup: 'Utilisez l’e-mail professionnel de votre candidature', t_expired: 'Session expirée', btn_continue: 'Continuer', btn_cancel: 'Annuler', btn_save: 'Enregistrer', last_used: 'Dernier utilisé', legal_prefix: 'En continuant, vous acceptez les', terms: 'Conditions', and: 'et la', privacy: 'Politique de confidentialité', sec_h2: 'Connexion et sécurité', st_verified: 'Vérifié', st_unbound: 'Non lié', st_set: 'Défini', st_nopwd: 'Non défini', st_linked: 'Connecté', st_unlinked: 'Non connecté', sup_badge: 'E-mail partenaire', sec_foot_prefix: 'Pour modifier un e-mail vérifié, un numéro ou un compte associé, ', sec_foot_cta: 'contactez le support' };

  function curLang() {
    const h = location.hash || '';
    const lm = h.match(/lang=(zh-Hant|zh|en|ja|fr)/);
    if (lm && COPY[lm[1]]) return lm[1];
    if (window.DVLang && COPY[DVLang.lang]) return DVLang.lang;
    return document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
  }
  const T = (k, vars = {}) => {
    const d = COPY[curLang()] || COPY.en;
    let s = d[k] != null ? d[k] : (COPY.en[k] || k);
    Object.keys(vars).forEach(vk => { s = s.replace(`{${vk}}`, vars[vk]); });
    return s;
  };
  const dialName = d => {
    const l = curLang();
    return l === 'zh' ? d.zh : (l === 'zh-Hant' ? d.hant : (l === 'ja' ? d.ja : (l === 'fr' ? d.fr : d.en)));
  };

  const maskEmail = em => {
    const s = String(em || '').trim(), at = s.indexOf('@');
    if (at <= 0) return s;
    const lo = s.slice(0, at), dom = s.slice(at);
    return lo.length <= 2 ? `${lo[0]}***${dom}` : `${lo[0]}***${lo[lo.length - 1]}${dom}`;
  };
  const maskPhone = (cc, raw) => {
    const d = String(raw || '').replace(/\D/g, '');
    if (d.length >= 8) return `${cc} ${d.slice(0, 3)}****${d.slice(-3)}`;
    if (d.length >= 6) return `${cc} ${d.slice(0, 2)}***${d.slice(-2)}`;
    return `${cc} ${d}`;
  };
  const toHalfWidth = s => String(s || '').replace(/[\uFF01-\uFF5E]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\u3000/g, ' ');
  const isValidEmail = s => /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,24}$/.test(s) && s.length <= 254;
  const isValidPwd = p => p.length >= 8 && p.length <= 64 && p === p.trim() && /[A-Za-z]/.test(p) && /\d/.test(p);

  function normalizePhoneInput(raw, currentDial) {
    let clean = toHalfWidth(raw).replace(/[\s\-().]/g, '');
    let dial = currentDial || '+86';
    if (clean.startsWith('00')) clean = '+' + clean.slice(2);
    if (clean.startsWith('+')) {
      const sorted = [...DIALS].sort((a, b) => b.dial.length - a.dial.length);
      const hit = sorted.find(d => clean.startsWith(d.dial));
      if (hit) { dial = hit.dial; clean = clean.slice(hit.dial.length); }
    }
    const digits = clean.replace(/\D/g, '');
    const meta = DIALS.find(d => d.dial === dial) || DIALS[0];
    const stripped = meta.strip0 && digits.startsWith('0') ? digits.slice(1) : digits;
    return { dial, digits: stripped, meta };
  }

  function ensureCss() {
    if (document.querySelector('link[href*="b02-auth.css"]')) return;
    const lk = document.createElement('link');
    lk.rel = 'stylesheet';
    lk.href = 'b02-auth.css';
    document.head.appendChild(lk);
  }

  const toast = (msg, opts) => { if (window.DVToast) window.DVToast(msg, opts || { info: true }); };

  const S = {
    mode: 'normal', // normal | guest | supplier | expired
    scene: 'book',
    step: 'entry',
    lockedEmail: '',
    activeBuyerMask: '',
    reenter: false,
    dial: '+86',
    isPhone: false,
    targetRaw: 'kai.lin@dvgo.travel',
    targetMasked: 'k***n@dvgo.travel',
    inFlight: false,
    otpFails: 0,
    otpCd: 0,
    otpTimer: 0,
    otpSmsTimer: 0,
    pwdFails: 0,
    pwdLockTimer: 0,
    capReturnStep: 'entry',
    capVerified: false,
    linkCtx: { provider: 'Facebook', emailVerified: true, maskedEmail: 'k***n@dvgo.travel', returnStep: 'entry' },
    onSuccess: null,
    opener: null,
    pwdReturnStep: 'otp'
  };

  let modalRoot = null, ccRoot = null, secDlgRoot = null, ccCallback = null;

  function ensureCCLayer() {
    if (ccRoot) return ccRoot;
    ccRoot = document.createElement('div');
    ccRoot.innerHTML = `
      <div class="scrim scrim--pop b02-cc-scrim" id="b02-cc-scrim" role="presentation" hidden></div>
      <div class="layer layer--pop layer--menu b02-cc-layer" id="b02-cc-menu" role="dialog" aria-label="Country code" hidden>
        <input type="text" class="input b02-cc-search" id="b02-cc-search" placeholder="${esc(T('ph_cc'))}">
        <div class="b02-cc-list" id="b02-cc-list" role="listbox"></div>
      </div>`;
    document.body.appendChild(ccRoot);
    ccRoot.querySelector('#b02-cc-scrim').onclick = closeCC;
    ccRoot.querySelector('#b02-cc-search').oninput = e => renderCCList(e.target.value);
    return ccRoot;
  }
  function closeCC() {
    if (!ccRoot) return;
    ccRoot.querySelector('#b02-cc-scrim').hidden = true;
    ccRoot.querySelector('#b02-cc-menu').hidden = true;
  }
  function renderCCList(q = '') {
    const list = ccRoot.querySelector('#b02-cc-list');
    const kw = q.trim().toLowerCase();
    const items = DIALS.filter(d => !kw || d.dial.includes(kw) || d.zh.includes(kw) || d.en.toLowerCase().includes(kw) || d.ja.includes(kw) || d.fr.includes(kw));
    list.innerHTML = items.map(d => {
      const sel = d.dial === S.dial;
      return `<button type="button" class="menu-item${sel ? ' menu-item--sel' : ''}" role="option" aria-selected="${sel}" data-dial="${d.dial}">
        <span>${esc(dialName(d))}</span>
        <span class="b02-cc-meta">${d.sms ? '' : `<span class="b02-cc-nosms">${esc(T('sms_email_only'))}</span>`}<span class="b02-cc-dial">${d.dial}</span></span>
      </button>`;
    }).join('');
    list.querySelectorAll('[data-dial]').forEach(b => b.onclick = () => {
      S.dial = b.dataset.dial;
      closeCC();
      if (ccCallback) ccCallback(S.dial);
    });
  }
  function openCC(anchorEl, curDial, onPick) {
    ensureCCLayer();
    S.dial = curDial || '+86';
    ccCallback = onPick;
    const scrim = ccRoot.querySelector('#b02-cc-scrim');
    const menu = ccRoot.querySelector('#b02-cc-menu');
    const search = ccRoot.querySelector('#b02-cc-search');
    search.placeholder = T('ph_cc');
    search.value = '';
    renderCCList('');
    scrim.hidden = false;
    menu.hidden = false;
    const r = anchorEl.getBoundingClientRect();
    if (window.innerWidth >= 1024) {
      menu.style.left = Math.max(12, Math.min(r.left, window.innerWidth - 396)) + 'px';
      menu.style.top = Math.min(r.bottom + 8, window.innerHeight - 328) + 'px';
    }
    search.focus();
  }

  function buildModalDOM() {
    ensureCss();
    if (modalRoot) return modalRoot;
    modalRoot = document.createElement('div');
    modalRoot.id = 'b02-modal-root';
    modalRoot.innerHTML = `
      <div class="scrim b02-auth-scrim" id="b02-scrim" role="presentation" hidden></div>
      <div class="layer layer--modal b02-w440" id="b02-modal" role="dialog" aria-modal="true" aria-labelledby="b02-title" hidden>
        <button type="button" class="layer-x" id="b02-x" aria-label="${esc(T('close'))}">${ic('x', 'ic ic-18')}</button>
        <div id="b02-step-host"></div>
      </div>`;
    document.body.appendChild(modalRoot);
    modalRoot.querySelector('#b02-scrim').onclick = () => { if (!S.inFlight) closeModal(true); };
    modalRoot.querySelector('#b02-x').onclick = () => closeModal(true);
    document.addEventListener('keydown', e => {
      if (!modalRoot || modalRoot.querySelector('#b02-modal').hidden) return;
      if (e.key === 'Escape') {
        if (ccRoot && !ccRoot.querySelector('#b02-cc-menu').hidden) { closeCC(); return; }
        if (!S.inFlight) closeModal(true);
      }
    });
    return modalRoot;
  }

  function clearTimers() {
    clearInterval(S.otpTimer); clearTimeout(S.otpSmsTimer); clearInterval(S.pwdLockTimer);
  }

  function startBtnCd(btn, sec = 60) {
    if (!btn) return;
    if (btn._cdTimer) clearInterval(btn._cdTimer);
    let left = sec;
    const orig = btn.dataset.origLbl || btn.textContent || T('resend');
    btn.dataset.origLbl = orig;
    const tick = () => {
      if (!btn.isConnected || left <= 0) {
        clearInterval(btn._cdTimer); btn._cdTimer = 0;
        btn.disabled = false; btn.textContent = T('resend');
        return;
      }
      btn.disabled = true; btn.textContent = `${left}s`; left--;
    };
    tick();
    btn._cdTimer = setInterval(tick, 1000);
  }

  function closeModal(userCancelled) {
    clearTimers();
    closeCC();
    if (!modalRoot) return;
    const wasInFlight = S.inFlight;
    S.inFlight = false;
    modalRoot.querySelector('#b02-scrim').hidden = true;
    modalRoot.querySelector('#b02-modal').hidden = true;
    if (wasInFlight && userCancelled) {
      toast(curLang() === 'zh' ? '已取消等待，正在核对会话状态' : 'Cancelled — checking session status');
    }
    if (userCancelled && S.mode === 'expired') {
      const pg = document.body.dataset.page;
      if (['you', 'bookings', 'order', 'quote', 'checkout'].includes(pg)) {
        if (window.DVStore) DVStore.signOut();
        location.reload();
        return;
      }
    }
    if (S.opener && S.opener.isConnected) S.opener.focus({ preventScroll: true });
  }

  function completeLogin(method, extra = {}) {
    clearTimers();
    S.inFlight = false;
    const email = extra.email || (S.isPhone ? '' : S.targetRaw);
    const phone = extra.phone || (S.isPhone ? maskPhone(S.dial, S.targetRaw) : '');
    const uPrev = window.DVStore ? DVStore.getUser() : {};
    const prevEmail = String(uPrev.email || '').toLowerCase();
    const nextEmail = String(email || uPrev.email || 'kai.lin@dvgo.travel').toLowerCase();

    if (S.mode === 'supplier' && !extra.skipOrgCheck) {
      if (nextEmail.includes('buyer') || nextEmail.includes('guest')) {
        S.step = 'nosup';
        renderStep();
        return;
      }
    }

    try { localStorage.setItem('dvgo-last-auth', method); } catch (_) {}
    if (window.DVStore) {
      DVStore.signIn({
        email: nextEmail,
        phone: phone || uPrev.phone || '',
        authMethod: S.mode === 'supplier' ? 'supplier_email' : method,
        isSupplier: S.mode === 'supplier' ? true : uPrev.isSupplier
      });
    }
    if (window.DVNav && DVNav.account) DVNav.account(true, (window.DVStore ? DVStore.getUser().name : 'Kai Lin'));
    closeModal(false);

    if (S.mode === 'expired' && prevEmail && nextEmail !== prevEmail) {
      toast(curLang() === 'zh' ? '已切换至新账号，为保护隐私已刷新页面数据' : 'Switched to a different account — page refreshed');
      setTimeout(() => location.reload(), 400);
      return;
    }
    if (typeof S.onSuccess === 'function') {
      S.onSuccess({ method, email: nextEmail });
    } else if (S.mode === 'supplier') {
      toast(curLang() === 'zh' ? '申请邮箱已验证，已签发 60 秒单次交接凭证进入服务商工作台' : 'Supplier email verified — opening workspace');
      if (window.DV && DV.openSupplierModal) DV.openSupplierModal(S.opener, { requireVerify: false });
    } else {
      toast(curLang() === 'zh' ? '已登录，刚才的内容已保留' : 'Signed in — your progress is saved');
    }
  }

  function renderStep(opts = {}) {
    const host = modalRoot.querySelector('#b02-step-host');
    const backBtn = () => window.DV && DV.ui ? DV.ui.modalBack({ id: 'b02-back', label: T('back') }) : `<button type="button" class="layer-back" id="b02-back" aria-label="${esc(T('back'))}">${ic('back', 'ic ic-18')}</button>`;
    const catMark = `<div class="auth-mark"><svg class="auth-mark-cat" aria-hidden="true"><use href="#cat"/></svg></div>`;
    let lastUsed = '';
    try { lastUsed = localStorage.getItem('dvgo-last-auth') || 'Google'; } catch (_) { lastUsed = 'Google'; }

    if (S.step === 'entry') {
      let title = T('t_entry'), sub = '';
      if (S.mode === 'supplier') { title = T('t_sup'); sub = T('sub_sup'); }
      else if (S.mode === 'expired') { title = T('t_expired'); sub = T('sub_expired'); }
      else if (S.mode === 'guest') { title = T(`g_${S.scene}_t`); sub = T(`g_${S.scene}_s`); }

      if (S.mode === 'supplier' && S.reenter) {
        host.innerHTML = `
          ${catMark}
          <h2 class="auth-title" id="b02-title">${esc(T('t_sup_reenter'))}</h2>
          <p class="auth-sub">${esc(T('sub_sup_reenter'))}</p>
          <div class="auth-notice is-show is-ok">${ic('okfill')}<span>${esc(maskEmail(S.lockedEmail || 'kai.lin@dvgo.travel'))} · ${esc(T('st_verified'))}</span></div>
          <button type="button" class="btn btn--l btn--brand auth-cta" id="b02-reenter-btn">${esc(T('btn_reenter_sup'))}</button>
          <div class="auth-alt-row"><button type="button" class="auth-text-btn" id="b02-switch-sup">${esc(T('btn_try_sup'))}</button></div>`;
        host.querySelector('#b02-reenter-btn').onclick = () => completeLogin('supplier_email', { email: S.lockedEmail || 'kai.lin@dvgo.travel' });
        host.querySelector('#b02-switch-sup').onclick = () => { S.reenter = false; S.lockedEmail = ''; renderStep(); };
        return;
      }

      const isSup = S.mode === 'supplier';
      const showSso = !isSup;
      const noticeHtml = S.activeBuyerMask && isSup
        ? `<div class="auth-notice auth-notice--inline is-show is-warn" id="b02-notice">${ic('info')}<span>${esc(T('sup_switch_warn', { m: S.activeBuyerMask }))}</span></div>`
        : `<div class="auth-notice auth-notice--inline is-warn" id="b02-notice" role="alert" aria-live="polite">${ic('alert')}<span id="b02-notice-txt"></span><button type="button" class="auth-notice-act" id="b02-notice-act" hidden></button></div>`;

      host.innerHTML = `
        ${catMark}
        <h2 class="auth-title${sub ? '' : ' is-solo'}" id="b02-title">${esc(title)}</h2>
        ${sub ? `<p class="auth-sub">${esc(sub)}</p>` : ''}
        ${noticeHtml}
        ${showSso ? `
          <div class="sso-grid">
            <button type="button" class="sso-btn" id="b02-sso-g">${lastUsed === 'Google' ? `<span class="sso-last">${esc(T('last_used'))}</span>` : ''}${GOOGLE_SVG}<span>Google</span></button>
            <button type="button" class="sso-btn" id="b02-sso-f">${lastUsed === 'Facebook' ? `<span class="sso-last">${esc(T('last_used'))}</span>` : ''}${FB_SVG}<span>Facebook</span></button>
          </div>
          <div class="auth-or"><span>${esc(T('or'))}</span></div>` : ''}
        <div class="input-group${isSup && S.lockedEmail ? ' is-readonly' : ''}" id="b02-id-box">
          ${!isSup ? `<div class="cc-wrap" id="b02-cc-wrap"><button type="button" class="cc-trigger" id="b02-cc-btn" aria-haspopup="listbox" aria-expanded="false"><span id="b02-cc-val">${esc(S.dial)}</span>${ic('down', 'ic ic-16')}</button></div>` : ''}
          <input type="${isSup ? 'email' : 'text'}" class="input" id="b02-id-inp" value="${esc(isSup && S.lockedEmail ? S.lockedEmail : (opts.prefill || ''))}" ${isSup && S.lockedEmail ? 'readonly' : ''} placeholder="${esc(isSup ? T('ph_sup_email') : T('ph_id'))}" autocomplete="username">
        </div>
        <div class="auth-notice auth-notice--inline is-warn" id="b02-sms-warn" role="status">${ic('info')}<span>${esc(T('sms_unsup'))}</span></div>
        <p class="field-err b02-err" id="b02-id-err" role="alert">${ic('alert')}<span id="b02-id-err-txt"></span></p>
        <div class="b02-escape-row" id="b02-escape-row"><button type="button" class="auth-text-btn" id="b02-escape-pwd">${esc(T('rateday_escape'))}</button></div>
        <button type="button" class="btn btn--l btn--brand auth-cta" id="b02-cta">${esc(T('btn_continue'))}</button>
        <p class="auth-legal">${esc(T('legal_prefix'))} <button type="button" data-policy>${esc(T('terms'))}</button> ${esc(T('and'))} <button type="button" data-policy>${esc(T('privacy'))}</button></p>`;

      const inp = host.querySelector('#b02-id-inp');
      const box = host.querySelector('#b02-id-box');
      const errEl = host.querySelector('#b02-id-err');
      const errTxt = host.querySelector('#b02-id-err-txt');
      const cta = host.querySelector('#b02-cta');
      const ccWrap = host.querySelector('#b02-cc-wrap');
      const ccBtn = host.querySelector('#b02-cc-btn');
      const ccVal = host.querySelector('#b02-cc-val');
      const smsWarn = host.querySelector('#b02-sms-warn');
      const escRow = host.querySelector('#b02-escape-row');

      const syncPhoneUi = () => {
        if (isSup) return;
        const v = inp.value.trim();
        const looksPhone = v.length >= 3 && !/[A-Za-z@]/.test(v) && /^[\d+\s\-().＋０-９（）－]+$/.test(v);
        S.isPhone = looksPhone;
        if (ccWrap) ccWrap.classList.toggle('is-show', looksPhone);
        if (looksPhone) {
          const norm = normalizePhoneInput(v, S.dial);
          if (norm.dial !== S.dial) { S.dial = norm.dial; if (ccVal) ccVal.textContent = S.dial; }
          if (/^(?:\+|＋|00)/.test(v) && norm.digits && inp.value !== norm.digits) {
            inp.value = norm.digits;
          }
          const unsup = !norm.meta.sms;
          smsWarn.classList.toggle('is-show', unsup);
          cta.disabled = unsup;
        } else {
          smsWarn.classList.remove('is-show');
          cta.disabled = false;
        }
      };

      inp.oninput = () => {
        box.classList.remove('is-err'); errEl.classList.remove('is-show'); escRow.classList.remove('is-show');
        syncPhoneUi();
      };
      inp.onkeydown = e => { if (e.key === 'Enter') cta.click(); };
      if (ccBtn) ccBtn.onclick = () => openCC(ccBtn, S.dial, d => { ccVal.textContent = d; syncPhoneUi(); });
      host.querySelectorAll('[data-policy]').forEach(b => b.onclick = e => { e.preventDefault(); if (window.DV && DV.openTermsModal) DV.openTermsModal(b); });

      const doSso = prov => {
        if (S.inFlight) return;
        S.inFlight = true;
        const btn = host.querySelector(prov === 'Google' ? '#b02-sso-g' : '#b02-sso-f');
        const orig = btn.innerHTML;
        btn.classList.add('is-loading');
        btn.innerHTML = `<span class="spin" aria-hidden="true"></span><span>${esc(T('connecting'))}</span>`;
        cta.disabled = true;
        setTimeout(() => {
          S.inFlight = false;
          if (!modalRoot || modalRoot.querySelector('#b02-modal').hidden) return;
          btn.classList.remove('is-loading'); btn.innerHTML = orig; cta.disabled = false;
          if (prov === 'Facebook') {
            S.linkCtx = { provider: 'Facebook', emailVerified: true, maskedEmail: 'k***n@dvgo.travel', returnStep: 'entry' };
            S.step = 'link';
            renderStep();
          } else {
            completeLogin('Google', { email: 'kai.lin@dvgo.travel' });
          }
        }, 420);
      };
      host.querySelector('#b02-sso-g')?.addEventListener('click', () => doSso('Google'));
      host.querySelector('#b02-sso-f')?.addEventListener('click', () => doSso('Facebook'));

      host.querySelector('#b02-escape-pwd').onclick = () => {
        const raw = inp.value.trim().toLowerCase() || 'kai.lin@dvgo.travel';
        S.targetRaw = raw; S.targetMasked = isValidEmail(raw) ? maskEmail(raw) : raw;
        S.pwdReturnStep = 'entry';
        S.step = 'pwd'; renderStep({ returnStep: 'entry' });
      };

      cta.onclick = () => {
        if (S.inFlight) return;
        const raw = inp.value.trim();
        if (isSup) {
          const em = raw.toLowerCase();
          if (!isValidEmail(em)) {
            box.classList.add('is-err'); errTxt.textContent = T('err_sup_email'); errEl.classList.add('is-show'); inp.focus(); return;
          }
          S.isPhone = false; S.targetRaw = em; S.targetMasked = maskEmail(em);
        } else if (S.isPhone) {
          const norm = normalizePhoneInput(raw, S.dial);
          if (!norm.meta.sms) { smsWarn.classList.add('is-show'); return; }
          if (norm.digits.length < norm.meta.min || norm.digits.length > norm.meta.max) {
            box.classList.add('is-err'); errTxt.textContent = T('err_id'); errEl.classList.add('is-show'); inp.focus(); return;
          }
          S.dial = norm.dial; S.targetRaw = norm.digits; S.targetMasked = maskPhone(norm.dial, norm.digits);
        } else {
          const em = raw.toLowerCase();
          if (!isValidEmail(em)) {
            box.classList.add('is-err'); errTxt.textContent = T('err_id'); errEl.classList.add('is-show'); inp.focus(); return;
          }
          S.targetRaw = em; S.targetMasked = maskEmail(em);
        }
        S.inFlight = true;
        cta.classList.add('is-loading');
        cta.innerHTML = `<span class="spin" aria-hidden="true"></span><span>${esc(T('sending'))}</span>`;
        inp.disabled = true;
        setTimeout(() => {
          S.inFlight = false;
          if (!modalRoot || modalRoot.querySelector('#b02-modal').hidden) return;
          S.otpFails = 0; S.step = 'otp';
          renderStep({ autoCooldown: true });
        }, 360);
      };

      if (opts.notice) {
        const nBox = host.querySelector('#b02-notice'), nTxt = host.querySelector('#b02-notice-txt'), nAct = host.querySelector('#b02-notice-act');
        if (opts.notice === 'rateday') {
          errTxt.textContent = T('rateday_err'); errEl.classList.add('is-show'); box.classList.add('is-err');
          escRow.classList.add('is-show');
        } else if (opts.notice === 'net') {
          nTxt.textContent = T('net_err'); nAct.textContent = T('retry'); nAct.hidden = false; nBox.classList.add('is-show');
          nAct.onclick = () => { nBox.classList.remove('is-show'); cta.click(); };
        } else if (opts.notice === 'rate60') {
          nTxt.textContent = T('rate60_err'); nBox.classList.add('is-show');
        }
      }
      if (opts.prefill) syncPhoneUi();
      if (opts.openCC && ccBtn) {
        if (ccWrap) ccWrap.classList.add('is-show');
        setTimeout(() => openCC(ccBtn, S.dial, d => { ccVal.textContent = d; syncPhoneUi(); }), 40);
      }
      setTimeout(() => { if (!inp.readOnly && !opts.openCC) inp.focus(); }, 40);
      return;
    }

    if (S.step === 'otp') {
      clearTimers();
      host.innerHTML = `
        ${backBtn()}
        ${catMark}
        <h2 class="auth-title" id="b02-title">${esc(T('t_otp'))}</h2>
        <p class="auth-sub">${esc(T('otp_sent'))} <strong class="num">${esc(S.targetMasked)}</strong></p>
        <div class="auth-notice is-warn" id="b02-otp-notice" role="alert">${ic('alert')}<span id="b02-otp-ntxt"></span></div>
        <div class="otp-grid" id="b02-otp-grid">${[0,1,2,3,4,5].map(i => `<input class="otp-cell" maxlength="1" inputmode="numeric" aria-label="Digit ${i + 1}" data-oi="${i}">`).join('')}</div>
        <p class="auth-otp-hint">${esc(T('otp_hint'))}</p>
        <p class="field-err b02-err b02-err--otp" id="b02-otp-err" role="alert">${ic('alert')}<span id="b02-otp-etxt">${esc(T('err_otp'))}</span></p>
        <div class="auth-meta">
          <button type="button" class="auth-text-btn" id="b02-resend" disabled>${esc(T('resend'))} 60s</button>
          <button type="button" class="auth-text-btn" id="b02-sms-fb" hidden>${esc(T('sms_fb'))}</button>
        </div>
        <button type="button" class="btn btn--l btn--brand auth-cta is-tight" id="b02-otp-cta">${esc(T('btn_continue'))}</button>
        <div class="auth-alt-row"><button type="button" class="auth-text-btn" id="b02-to-pwd">${esc(T('use_pwd'))}</button></div>`;

      const cells = [...host.querySelectorAll('.otp-cell')];
      const cta = host.querySelector('#b02-otp-cta');
      const resendBtn = host.querySelector('#b02-resend');
      const smsFb = host.querySelector('#b02-sms-fb');
      const errEl = host.querySelector('#b02-otp-err');
      const errTxt = host.querySelector('#b02-otp-etxt');
      const notice = host.querySelector('#b02-otp-notice');
      const nTxt = host.querySelector('#b02-otp-ntxt');

      const startCd = (sec = 60) => {
        clearInterval(S.otpTimer); S.otpCd = sec;
        const tick = () => {
          if (S.otpCd <= 0) { clearInterval(S.otpTimer); resendBtn.disabled = false; resendBtn.textContent = T('resend'); return; }
          resendBtn.disabled = true; resendBtn.textContent = `${T('resend')} ${S.otpCd}s`; S.otpCd--;
        };
        tick(); S.otpTimer = setInterval(tick, 1000);
      };
      startCd(opts.state === 'lock5' ? 0 : 60);

      if (S.isPhone) {
        if (opts.state === 'smsfail') {
          nTxt.textContent = T('sms_fail'); notice.classList.add('is-show'); smsFb.hidden = false;
        } else {
          S.otpSmsTimer = setTimeout(() => { smsFb.hidden = false; }, 30000);
        }
      }
      smsFb.onclick = () => { S.isPhone = false; S.step = 'entry'; renderStep(); };
      host.querySelector('#b02-back').onclick = () => { S.step = 'entry'; renderStep(); };
      host.querySelector('#b02-to-pwd').onclick = () => { S.pwdReturnStep = 'otp'; S.step = 'pwd'; renderStep(); };

      const lockSingleCode5 = () => {
        cells.forEach(c => { c.value = ''; c.disabled = true; c.classList.add('is-err'); });
        cta.disabled = true;
        errTxt.textContent = T('err_otp_5'); errEl.classList.add('is-show');
      };

      resendBtn.onclick = () => {
        if (resendBtn.disabled) return;
        S.otpFails = 0;
        cells.forEach(c => { c.disabled = false; c.value = ''; c.classList.remove('is-err'); });
        cta.disabled = false; errEl.classList.remove('is-show');
        startCd(60);
        toast(curLang() === 'zh' ? '验证码已重新发送，演示码 123456' : 'New code sent (demo: 123456)');
        cells[0].focus();
      };

      const submitOtp = () => {
        if (S.inFlight || cta.disabled) return;
        const code = cells.map(c => c.value).join('');
        if (!/^\d{6}$/.test(code)) { errTxt.textContent = T('err_otp'); errEl.classList.add('is-show'); return; }
        S.inFlight = true;
        cta.classList.add('is-loading'); cta.innerHTML = `<span class="spin" aria-hidden="true"></span><span>${esc(T('verifying'))}</span>`;
        cells.forEach(c => { c.disabled = true; });
        setTimeout(() => {
          S.inFlight = false;
          if (!modalRoot || modalRoot.querySelector('#b02-modal').hidden) return;
          cta.classList.remove('is-loading'); cta.textContent = T('btn_continue');
          if (code === '000000') {
            S.otpFails++;
            if (S.otpFails >= 5) { lockSingleCode5(); return; }
            cells.forEach(c => { c.disabled = false; c.value = ''; c.classList.add('is-err'); });
            errTxt.textContent = T('err_otp'); errEl.classList.add('is-show'); cells[0].focus();
            return;
          }
          if (S.targetRaw.includes('blocked') || S.targetRaw.includes('frozen')) { S.step = 'blocked'; renderStep(); return; }
          completeLogin(S.isPhone ? 'phone_otp' : 'email_otp');
        }, 360);
      };
      cta.onclick = submitOtp;

      cells.forEach((c, idx) => {
        c.oninput = () => {
          c.value = c.value.replace(/\D/g, '').slice(-1);
          cells.forEach(x => x.classList.remove('is-err')); errEl.classList.remove('is-show');
          if (c.value && idx < 5) cells[idx + 1].focus();
          if (cells.every(x => /^\d$/.test(x.value))) submitOtp();
        };
        c.onkeydown = e => { if (e.key === 'Backspace' && !c.value && idx > 0) cells[idx - 1].focus(); };
        c.onpaste = e => {
          e.preventDefault();
          const digits = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
          digits.split('').forEach((d, k) => { if (cells[k]) cells[k].value = d; });
          if (digits.length === 6) submitOtp();
          else if (cells[digits.length]) cells[digits.length].focus();
        };
      });

      if (opts.state === 'lock5') lockSingleCode5();
      else setTimeout(() => cells[0].focus(), 40);
      return;
    }

    if (S.step === 'pwd') {
      const fromLink = !!opts.fromLink;
      host.innerHTML = `
        ${backBtn()}
        ${catMark}
        <h2 class="auth-title" id="b02-title">${esc(fromLink ? T('t_link') : T('t_pwd'))}</h2>
        <p class="auth-sub num">${esc(fromLink ? S.linkCtx.maskedEmail : S.targetMasked)}</p>
        <div class="auth-notice is-warn${opts.err ? ' is-show' : ''}" id="b02-pwd-n" role="alert">${ic('alert')}<p>${esc(T('err_pwd_neutral'))}</p></div>
        <div class="auth-notice is-err" id="b02-pwd-lock" role="alert">${ic('lock')}<p id="b02-pwd-ltxt"></p></div>
        <div class="input-group" id="b02-pwd-box">
          <input type="password" class="input" id="b02-pwd-inp" placeholder="${esc(T('ph_pwd'))}" autocomplete="current-password">
          <button type="button" class="input-group-act" id="b02-pwd-eye">${esc(T('show'))}</button>
        </div>
        <p class="field-err b02-err" id="b02-pwd-err" role="alert">${ic('alert')}<span>${esc(T('err_pwd'))}</span></p>
        <div class="auth-meta-r"><button type="button" class="auth-text-btn" id="b02-to-forgot">${esc(T('forgot'))}</button></div>
        <button type="button" class="btn btn--l btn--brand auth-cta is-tight" id="b02-pwd-cta">${esc(T('btn_continue'))}</button>
        <div class="auth-alt-row"><button type="button" class="auth-text-btn" id="b02-pwd-alt">${esc(fromLink ? T('use_code_confirm') : T('use_code'))}</button></div>`;

      const inp = host.querySelector('#b02-pwd-inp'), box = host.querySelector('#b02-pwd-box'), eye = host.querySelector('#b02-pwd-eye'), cta = host.querySelector('#b02-pwd-cta');
      eye.onclick = () => { const show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; eye.textContent = show ? T('hide') : T('show'); };
      host.querySelector('#b02-back').onclick = () => { S.step = fromLink ? 'link' : (opts.returnStep || S.pwdReturnStep || 'otp'); renderStep(); };
      host.querySelector('#b02-pwd-alt').onclick = () => { S.step = fromLink ? 'link' : (opts.returnStep || S.pwdReturnStep || 'otp'); renderStep(); };
      host.querySelector('#b02-to-forgot').onclick = () => { S.step = 'forgot'; renderStep({ fromLink }); };

      const triggerLock = () => {
        inp.disabled = true; cta.disabled = true;
        const lockEl = host.querySelector('#b02-pwd-lock'), ltxt = host.querySelector('#b02-pwd-ltxt');
        let left = 900;
        const tick = () => {
          const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');
          ltxt.textContent = `${T('err_pwd_lock')} (${mm}:${ss})`;
          lockEl.classList.add('is-show');
        };
        tick(); clearInterval(S.pwdLockTimer);
        S.pwdLockTimer = setInterval(() => { left--; if (left <= 0) { clearInterval(S.pwdLockTimer); S.pwdFails = 0; renderStep(); } else tick(); }, 1000);
      };

      cta.onclick = () => {
        if (S.inFlight || cta.disabled) return;
        const v = inp.value;
        if (!v) { box.classList.add('is-err'); host.querySelector('#b02-pwd-err').classList.add('is-show'); inp.focus(); return; }
        S.inFlight = true; cta.classList.add('is-loading'); cta.innerHTML = `<span class="spin" aria-hidden="true"></span><span>${esc(T('signing_in'))}</span>`;
        setTimeout(() => {
          S.inFlight = false;
          if (!modalRoot || modalRoot.querySelector('#b02-modal').hidden) return;
          cta.classList.remove('is-loading'); cta.textContent = T('btn_continue');
          if (v === 'wrong' || S.targetRaw.includes('unver')) {
            S.pwdFails++;
            host.querySelector('#b02-pwd-n').classList.add('is-show');
            if (S.pwdFails >= 5) triggerLock();
            return;
          }
          completeLogin('password');
        }, 380);
      };
      inp.oninput = () => { box.classList.remove('is-err'); host.querySelector('#b02-pwd-err').classList.remove('is-show'); };
      inp.onkeydown = e => { if (e.key === 'Enter') cta.click(); };
      if (opts.lock) triggerLock();
      else setTimeout(() => inp.focus(), 40);
      return;
    }

    if (S.step === 'forgot') {
      host.innerHTML = `
        ${backBtn()}
        ${catMark}
        <h2 class="auth-title" id="b02-title">${esc(T('t_forgot'))}</h2>
        <p class="auth-sub"><strong class="num">${esc(S.targetMasked)}</strong> · ${esc(T('forgot_sub'))}</p>
        <div class="auth-notice is-show">${ic('info')}<p>${esc(T('forgot_neutral'))}</p></div>
        <div class="auth-notice is-warn${opts.timeout ? ' is-show' : ''}" id="b02-f-to" role="alert">${ic('alert')}<p>${esc(T('net_err'))}</p><button type="button" class="auth-notice-act" id="b02-f-retry">${esc(T('retry'))}</button></div>
        <div class="b02-stack">
          <div>
            <div class="input-group" id="b02-fc-box">
              <input type="text" class="input num" id="b02-fc" maxlength="6" inputmode="numeric" placeholder="${esc(T('ph_code6'))}">
              <button type="button" class="input-group-act" id="b02-fsend">${esc(T('resend'))}</button>
            </div>
            <p class="field-err b02-err" id="b02-fc-err" role="alert">${ic('alert')}<span>${esc(T('err_code6'))}</span></p>
          </div>
          <div>
            <div class="input-group" id="b02-fp-box">
              <input type="password" class="input" id="b02-fp" maxlength="64" placeholder="${esc(T('ph_newpwd'))}" autocomplete="new-password">
              <button type="button" class="input-group-act" id="b02-feye">${esc(T('show'))}</button>
            </div>
            <p class="field-err b02-err" id="b02-fp-err" role="alert">${ic('alert')}<span>${esc(T('err_newpwd'))}</span></p>
          </div>
        </div>
        <div class="auth-rules">
          <span class="auth-rule" id="b02-rlen">${ic('okfill')}<span>${esc(T('rule_len'))}</span></span>
          <span class="auth-rule" id="b02-rmix">${ic('okfill')}<span>${esc(T('rule_mix'))}</span></span>
        </div>
        <button type="button" class="btn btn--l btn--brand auth-cta" id="b02-fcta">${esc(T('btn_reset'))}</button>`;
      const fc = host.querySelector('#b02-fc'), fp = host.querySelector('#b02-fp'), feye = host.querySelector('#b02-feye'), fcta = host.querySelector('#b02-fcta'), fsend = host.querySelector('#b02-fsend');
      host.querySelector('#b02-back').onclick = () => { S.step = 'pwd'; renderStep(); };
      host.querySelector('#b02-f-retry')?.addEventListener('click', () => { host.querySelector('#b02-f-to').classList.remove('is-show'); fcta.click(); });
      if (fsend) fsend.onclick = () => { startBtnCd(fsend); toast(curLang() === 'zh' ? '验证码已重新发送（演示 123456）' : 'Code resent (demo: 123456)'); };
      feye.onclick = () => { const sh = fp.type === 'password'; fp.type = sh ? 'text' : 'password'; feye.textContent = sh ? T('hide') : T('show'); };
      fp.oninput = () => {
        const v = fp.value;
        host.querySelector('#b02-rlen').classList.toggle('is-ok', v.length >= 8 && v.length <= 64 && v === v.trim());
        host.querySelector('#b02-rmix').classList.toggle('is-ok', /[A-Za-z]/.test(v) && /\d/.test(v));
        host.querySelector('#b02-fp-box').classList.remove('is-err'); host.querySelector('#b02-fp-err').classList.remove('is-show');
      };
      fc.oninput = () => { fc.value = fc.value.replace(/\D/g, '').slice(0, 6); host.querySelector('#b02-fc-box').classList.remove('is-err'); host.querySelector('#b02-fc-err').classList.remove('is-show'); };
      fcta.onclick = () => {
        let bad = false;
        if (!/^\d{6}$/.test(fc.value)) { host.querySelector('#b02-fc-box').classList.add('is-err'); host.querySelector('#b02-fc-err').classList.add('is-show'); bad = true; }
        if (!isValidPwd(fp.value)) { host.querySelector('#b02-fp-box').classList.add('is-err'); host.querySelector('#b02-fp-err').classList.add('is-show'); bad = true; }
        if (bad) return;
        S.inFlight = true; fcta.classList.add('is-loading'); fcta.innerHTML = `<span class="spin" aria-hidden="true"></span><span>${esc(T('resetting'))}</span>`;
        setTimeout(() => {
          S.inFlight = false;
          if (window.DVStore) DVStore.setUser({ hasPwd: true });
          toast(curLang() === 'zh' ? '密码已重置，其他设备已退出并发送安全邮件' : 'Password reset — other devices signed out');
          completeLogin('password');
        }, 420);
      };
      return;
    }

    if (S.step === 'link') {
      const unver = !S.linkCtx.emailVerified;
      host.innerHTML = `
        ${backBtn()}
        ${catMark}
        <h2 class="auth-title" id="b02-title">${esc(T('t_link'))}</h2>
        <p class="auth-sub">${esc(S.linkCtx.maskedEmail)} · ${esc(S.linkCtx.provider)}</p>
        ${unver ? `<div class="auth-notice is-warn is-show">${ic('info')}<p>${esc(T('link_unver'))}</p></div>` : ''}
        <div class="input-group" id="b02-lk-box">
          <input type="text" class="input num" id="b02-lk-code" maxlength="6" inputmode="numeric" placeholder="${esc(T('ph_code6'))}">
          <button type="button" class="input-group-act" id="b02-lk-send">${esc(T('send_code'))}</button>
        </div>
        <p class="field-err b02-err b02-err--link" id="b02-lk-err" role="alert">${ic('alert')}<span>${esc(T('err_otp'))}</span></p>
        <button type="button" class="btn btn--l btn--brand auth-cta" id="b02-lk-cta">${esc(T('btn_link_ok'))}</button>
        ${!unver ? `<div class="auth-alt-row"><button type="button" class="auth-text-btn" id="b02-lk-pwd">${esc(T('use_pwd_confirm'))}</button></div>` : ''}`;
      host.querySelector('#b02-back').onclick = () => { S.step = 'entry'; renderStep(); };
      host.querySelector('#b02-lk-send').onclick = e => { startBtnCd(e.target); toast(curLang() === 'zh' ? '已发送 6 位邮箱验证码（演示 123456）' : '6-digit code sent (demo: 123456)'); };
      host.querySelector('#b02-lk-pwd')?.addEventListener('click', () => { S.step = 'pwd'; renderStep({ fromLink: true }); });
      host.querySelector('#b02-lk-cta').onclick = () => {
        const v = host.querySelector('#b02-lk-code').value.replace(/\D/g, '');
        if (!/^\d{6}$/.test(v)) { host.querySelector('#b02-lk-box').classList.add('is-err'); host.querySelector('#b02-lk-err').classList.add('is-show'); return; }
        if (window.DVStore) DVStore.setUser({ fbLinked: true });
        completeLogin(S.linkCtx.provider);
      };
      return;
    }

    if (S.step === 'captcha') {
      S.capVerified = false;
      const isTimeout = !!opts.timeout;
      host.innerHTML = `
        ${backBtn()}
        <div class="auth-status-mark">${ic('shield')}</div>
        <h2 class="auth-title" id="b02-title">${esc(T('t_cap'))}</h2>
        <p class="auth-sub">${esc(T('cap_sub'))}</p>
        <div class="cap-widget${isTimeout ? ' is-timeout' : ''}" id="b02-cap-widget">
          <button type="button" class="cap-check-btn" id="b02-cap-trigger" role="checkbox" aria-checked="false" ${isTimeout ? 'hidden' : ''}>
            <span class="cap-box" id="b02-cap-box" aria-hidden="true"></span>
            <span class="cap-label" id="b02-cap-label">${esc(T('cap_idle'))}</span>
          </button>
          <div class="cap-timeout-row" id="b02-cap-to" ${isTimeout ? '' : 'hidden'}>
            <span class="cap-to-msg">${ic('alert')}<span>${esc(T('cap_timeout'))}</span></span>
            <button type="button" class="btn btn--s btn--line" id="b02-cap-reload">${esc(T('cap_reload'))}</button>
          </div>
          <div class="cap-brand" aria-hidden="true">${ic('shield', 'ic ic-14')}<span>${esc(T('cap_badge'))}</span></div>
        </div>
        <p class="field-err b02-err" id="b02-cap-err" role="alert">${ic('alert')}<span>${esc(T('cap_err'))}</span></p>
        <button type="button" class="btn btn--l btn--brand auth-cta" id="b02-cap-cta">${esc(T('btn_continue'))}</button>`;
      host.querySelector('#b02-back').onclick = () => { S.step = S.capReturnStep || 'entry'; renderStep(); };
      const widget = host.querySelector('#b02-cap-widget');
      const trigger = host.querySelector('#b02-cap-trigger');
      const box = host.querySelector('#b02-cap-box');
      const lbl = host.querySelector('#b02-cap-label');
      const errEl = host.querySelector('#b02-cap-err');
      const toRow = host.querySelector('#b02-cap-to');
      let checking = false;
      trigger.onclick = () => {
        if (checking || S.capVerified) return;
        checking = true;
        errEl.classList.remove('is-show');
        widget.classList.remove('is-err');
        widget.classList.add('is-checking');
        box.innerHTML = `<span class="spin" aria-hidden="true"></span>`;
        lbl.textContent = T('cap_checking');
        setTimeout(() => {
          checking = false;
          S.capVerified = true;
          widget.classList.remove('is-checking');
          widget.classList.add('is-ok');
          trigger.setAttribute('aria-checked', 'true');
          box.innerHTML = ic('okfill', 'ic ic-18');
          lbl.textContent = T('cap_ok');
        }, 380);
      };
      host.querySelector('#b02-cap-reload').onclick = () => {
        widget.classList.remove('is-timeout', 'is-err');
        toRow.hidden = true;
        trigger.hidden = false;
        trigger.focus();
      };
      host.querySelector('#b02-cap-cta').onclick = () => {
        if (!S.capVerified) {
          widget.classList.add('is-err');
          errEl.classList.add('is-show');
          return;
        }
        S.step = 'otp'; renderStep({ autoCooldown: true });
      };
      return;
    }

    if (S.step === 'sso-email') {
      host.innerHTML = `
        ${backBtn()}
        ${catMark}
        <h2 class="auth-title" id="b02-title">${esc(T('t_sso_em'))}</h2>
        <p class="auth-sub">${esc(T('sso_em_sub'))}</p>
        <div class="input-group" id="b02-se-box"><input type="email" class="input" id="b02-se-inp" placeholder="name@example.com"></div>
        <p class="field-err b02-err" id="b02-se-err" role="alert">${ic('alert')}<span id="b02-se-etxt">${esc(T('err_email'))}</span></p>
        <button type="button" class="btn btn--l btn--brand auth-cta" id="b02-se-cta">${esc(T('send_code'))}</button>`;
      host.querySelector('#b02-back').onclick = () => { S.step = 'entry'; renderStep(); };
      host.querySelector('#b02-se-cta').onclick = () => {
        const em = host.querySelector('#b02-se-inp').value.trim().toLowerCase();
        if (!isValidEmail(em)) { host.querySelector('#b02-se-box').classList.add('is-err'); host.querySelector('#b02-se-etxt').textContent = T('err_email'); host.querySelector('#b02-se-err').classList.add('is-show'); return; }
        if (em.includes('taken')) { host.querySelector('#b02-se-box').classList.add('is-err'); host.querySelector('#b02-se-etxt').textContent = T('err_fb_dup'); host.querySelector('#b02-se-err').classList.add('is-show'); return; }
        S.targetRaw = em; S.targetMasked = maskEmail(em); S.isPhone = false; S.step = 'otp'; renderStep({ autoCooldown: true });
      };
      return;
    }

    if (S.step === 'nosup') {
      host.innerHTML = `
        <div class="auth-status-mark is-warn">${ic('alert')}</div>
        <h2 class="auth-title" id="b02-title">${esc(T('t_nosup'))}</h2>
        <p class="auth-sub">${esc(T('sub_nosup'))}</p>
        <div class="auth-status-acts">
          <button type="button" class="btn btn--l btn--brand" id="b02-ns-try">${esc(T('btn_try_sup'))}</button>
          <button type="button" class="btn btn--l btn--line" id="b02-ns-stay">${esc(T('btn_stay_home'))}</button>
        </div>`;
      host.querySelector('#b02-ns-try').onclick = () => { S.lockedEmail = ''; S.step = 'entry'; renderStep(); };
      host.querySelector('#b02-ns-stay').onclick = () => closeModal(false);
      return;
    }

    if (S.step === 'blocked') {
      host.innerHTML = `
        <div class="auth-status-mark is-err">${ic('lock')}</div>
        <h2 class="auth-title" id="b02-title">${esc(T('t_blocked'))}</h2>
        <p class="auth-sub">${esc(T('sub_blocked'))}</p>
        <div class="auth-status-acts">
          <button type="button" class="btn btn--l btn--brand" id="b02-blk-sup">${esc(T('btn_support'))}</button>
          <button type="button" class="btn btn--l btn--line" id="b02-blk-sw">${esc(T('btn_switch_acct'))}</button>
        </div>`;
      host.querySelector('#b02-blk-sup').onclick = () => { closeModal(false); if (window.DV && DV.openSupportModal) DV.openSupportModal({ subject: T('t_blocked') }); };
      host.querySelector('#b02-blk-sw').onclick = () => { S.step = 'entry'; renderStep(); };
    }
  }

  function open(opts = {}) {
    buildModalDOM();
    closeCC();
    clearTimers();
    S.mode = opts.mode || 'normal';
    S.scene = opts.scene || 'book';
    S.step = opts.step || 'entry';
    S.dial = opts.dial || '+86';
    S.lockedEmail = opts.lockedEmail || '';
    S.activeBuyerMask = opts.activeBuyerMask || '';
    S.reenter = !!opts.reenter;
    S.onSuccess = opts.onSuccess || null;
    S.opener = opts.opener || document.activeElement;
    S.inFlight = false;
    S.pwdReturnStep = opts.returnStep || 'otp';
    if (opts.linkCtx) S.linkCtx = { ...S.linkCtx, ...opts.linkCtx };
    if (opts.targetPhone) { S.isPhone = true; S.targetRaw = opts.targetPhone; S.targetMasked = maskPhone(S.dial, opts.targetPhone); }
    else if (opts.targetEmail) { S.isPhone = false; S.targetRaw = opts.targetEmail; S.targetMasked = maskEmail(opts.targetEmail); }
    modalRoot.querySelector('#b02-scrim').hidden = false;
    modalRoot.querySelector('#b02-modal').hidden = false;
    renderStep(opts);
  }

  // ───────── M6 · you.html 轻量化「登录与安全」（5 行凭证只读展示 + 验证/首绑主邮箱 + 首设/改密，零注销） ─────────
  function ensureSecDlg() {
    ensureCss();
    if (secDlgRoot) return secDlgRoot;
    secDlgRoot = document.createElement('div');
    secDlgRoot.id = 'b02-sec-dlg-root';
    secDlgRoot.innerHTML = `
      <div class="scrim b02-auth-scrim" id="b02-sd-scrim" role="presentation" hidden></div>
      <div class="layer layer--modal b02-w440 b02-sec-dlg" id="b02-sd-box" role="dialog" aria-modal="true" aria-labelledby="b02-sd-t" hidden>
        <button type="button" class="layer-x" id="b02-sd-x" aria-label="${esc(T('close'))}">${ic('x', 'ic ic-18')}</button>
        <h2 class="auth-title auth-title--left" id="b02-sd-t"></h2>
        <p class="auth-sub auth-sub--left" id="b02-sd-s"></p>
        <div id="b02-sd-b"></div>
        <div class="layer-foot">
          <button type="button" class="btn btn--m btn--line" id="b02-sd-cancel">${esc(T('btn_cancel'))}</button>
          <button type="button" class="btn btn--m btn--brand" id="b02-sd-ok"></button>
        </div>
      </div>`;
    document.body.appendChild(secDlgRoot);
    const close = () => {
      closeCC();
      secDlgRoot.querySelector('#b02-sd-scrim').hidden = true;
      secDlgRoot.querySelector('#b02-sd-box').hidden = true;
    };
    secDlgRoot.querySelector('#b02-sd-scrim').onclick = close;
    secDlgRoot.querySelector('#b02-sd-x').onclick = close;
    secDlgRoot.querySelector('#b02-sd-cancel').onclick = close;
    secDlgRoot._close = close;
    return secDlgRoot;
  }

  function mountSecuritySection(container, opts = {}) {
    ensureCss();
    if (!container) return;
    const u = window.DVStore ? DVStore.getUser() : { name: 'Kai Lin', email: 'kai.lin@dvgo.travel', phone: '', hasPwd: false, googleLinked: true, fbLinked: false, isSupplier: false };
    const st = {
      email: opts.pureSso ? '' : (u.email || 'kai.lin@dvgo.travel'),
      emailStatus: opts.unverified ? 'unverified' : (opts.pureSso ? 'none' : 'verified'),
      phone: opts.pureSso ? '' : (u.phone || ''),
      hasPwd: opts.hasPwd != null ? opts.hasPwd : !!u.hasPwd,
      googleLinked: opts.pureSso ? true : (u.googleLinked !== false),
      googleMail: u.googleMail || u.email || 'kai.lin@dvgo.travel',
      fbLinked: opts.pureSso ? false : !!u.fbLinked,
      fbMail: u.fbMail || 'k***n@fbmail.com',
      isSupplier: !!(opts.isSupplier || u.isSupplier)
    };

    function openSubDialog(kind) {
      const root = ensureSecDlg();
      const t = root.querySelector('#b02-sd-t'), s = root.querySelector('#b02-sd-s'), b = root.querySelector('#b02-sd-b'), ok = root.querySelector('#b02-sd-ok');
      ok.className = 'btn btn--m btn--brand'; ok.disabled = false;

      if (kind === 'verify-email' || kind === 'bind-email') {
        const isVerify = kind === 'verify-email';
        t.textContent = isVerify ? T('em_verify_t') : T('em_bind_t');
        s.textContent = isVerify ? T('em_verify_sub') : T('em_bind_sub');
        b.innerHTML = `<div class="b02-stack">
          <div class="input-group${isVerify ? ' is-readonly' : ''}"><input type="email" class="input" id="sd-em" value="${esc(isVerify ? st.email : '')}" ${isVerify ? 'readonly' : ''} placeholder="name@example.com"></div>
          <div class="input-group"><input type="text" class="input num" id="sd-emc" maxlength="6" inputmode="numeric" placeholder="${esc(T('ph_code6'))}"><button type="button" class="input-group-act" id="sd-ems">${esc(T('send_code'))}</button></div>
        </div><p class="field-err b02-sec-inline-err" id="sd-err" role="alert">${ic('alert')}<span></span></p>`;
        ok.textContent = isVerify ? T('btn_verify') : T('btn_confirm_bind');
        const showErr = msg => { const e = b.querySelector('#sd-err'); e.querySelector('span').textContent = msg; e.classList.add('is-show'); };
        b.querySelector('#sd-ems').onclick = e => {
          b.querySelector('#sd-err').classList.remove('is-show');
          const em = b.querySelector('#sd-em').value.trim().toLowerCase();
          if (!isVerify) {
            if (!isValidEmail(em)) { showErr(T('err_email')); return; }
            if (em.includes('taken')) { showErr(T('err_taken_em')); return; }
          }
          startBtnCd(e.target);
          toast(curLang() === 'zh' ? '6 位验证码已发出（演示 123456）' : '6-digit code sent (demo: 123456)');
        };
        ok.onclick = () => {
          const em = b.querySelector('#sd-em').value.trim().toLowerCase();
          const code = b.querySelector('#sd-emc').value.replace(/\D/g, '');
          if (!isValidEmail(em)) { showErr(T('err_email')); return; }
          if (!/^\d{6}$/.test(code)) { showErr(T('err_code6')); return; }
          st.email = em; st.emailStatus = 'verified';
          if (isVerify) st.hasPwd = false;
          if (window.DVStore) DVStore.setUser({ email: em, hasPwd: st.hasPwd });
          root._close(); renderRows();
          toast(isVerify
            ? (curLang() === 'zh' ? '主邮箱已验证，已清空旧密并退出其他设备' : 'Email verified — old devices signed out')
            : (curLang() === 'zh' ? '主邮箱已绑定' : 'Primary email linked'));
        };
      } else if (kind === 'pwd') {
        if (st.emailStatus !== 'verified' && !st.phone) {
          t.textContent = T('pwd_guide_t'); s.textContent = T('pwd_guide_sub'); b.innerHTML = '';
          ok.textContent = T('btn_go_bind_em');
          ok.onclick = () => openSubDialog('bind-email');
        } else if (!st.hasPwd) {
          t.textContent = T('pwd_set_t'); s.textContent = T('pwd_set_sub');
          b.innerHTML = `<div class="input-group"><input type="password" class="input" id="sd-np" maxlength="64" placeholder="${esc(T('ph_newpwd'))}"><button type="button" class="input-group-act" id="sd-ne">${esc(T('show'))}</button></div>
            <div class="auth-rules"><span class="auth-rule" id="sd-rl">${ic('okfill')}<span>${esc(T('rule_len'))}</span></span><span class="auth-rule" id="sd-rm">${ic('okfill')}<span>${esc(T('rule_mix'))}</span></span></div>
            <p class="field-err b02-sec-inline-err" id="sd-err" role="alert">${ic('alert')}<span></span></p>`;
          ok.textContent = T('btn_save_pwd');
          const np = b.querySelector('#sd-np'), ne = b.querySelector('#sd-ne');
          ne.onclick = () => { const sh = np.type === 'password'; np.type = sh ? 'text' : 'password'; ne.textContent = sh ? T('hide') : T('show'); };
          np.oninput = () => {
            b.querySelector('#sd-rl').classList.toggle('is-ok', np.value.length >= 8 && np.value.length <= 64 && np.value === np.value.trim());
            b.querySelector('#sd-rm').classList.toggle('is-ok', /[A-Za-z]/.test(np.value) && /\d/.test(np.value));
          };
          ok.onclick = () => {
            if (!isValidPwd(np.value)) { b.querySelector('#sd-err span').textContent = T('err_newpwd'); b.querySelector('#sd-err').classList.add('is-show'); return; }
            st.hasPwd = true; if (window.DVStore) DVStore.setUser({ hasPwd: true });
            root._close(); renderRows();
            toast(curLang() === 'zh' ? '登录密码已设置' : 'Password set');
          };
        } else {
          let useOtp = false;
          const renderChg = () => {
            t.textContent = T('pwd_chg_t'); s.textContent = T('pwd_chg_sub');
            b.innerHTML = `<div class="b02-stack">
              <div>
                <div class="b02-field-lbl"><span>${esc(useOtp ? T('ph_code6') : T('lbl_cur_pwd'))}</span><button type="button" class="auth-text-btn" id="sd-sw-otp">${esc(useOtp ? T('back_cur_pwd') : T('forgot_cur_pwd'))}</button></div>
                ${useOtp
                  ? `<div class="input-group"><input type="text" class="input num" id="sd-cp-otp" maxlength="6" inputmode="numeric" placeholder="${esc(T('ph_code6'))}"><button type="button" class="input-group-act" id="sd-cp-send">${esc(T('send_code'))}</button></div>`
                  : `<div class="input-group"><input type="password" class="input" id="sd-cp" placeholder="${esc(T('lbl_cur_pwd'))}"><button type="button" class="input-group-act" id="sd-ce">${esc(T('show'))}</button></div>`}
              </div>
              <div>
                <div class="b02-field-lbl"><span>${esc(T('lbl_new_pwd'))}</span></div>
                <div class="input-group"><input type="password" class="input" id="sd-np" maxlength="64" placeholder="${esc(T('ph_newpwd'))}"><button type="button" class="input-group-act" id="sd-ne">${esc(T('show'))}</button></div>
                <div class="auth-rules"><span class="auth-rule" id="sd-rl">${ic('okfill')}<span>${esc(T('rule_len'))}</span></span><span class="auth-rule" id="sd-rm">${ic('okfill')}<span>${esc(T('rule_mix'))}</span></span></div>
              </div>
            </div><p class="field-err b02-sec-inline-err" id="sd-err" role="alert">${ic('alert')}<span></span></p>`;
            b.querySelector('#sd-sw-otp').onclick = () => { useOtp = !useOtp; renderChg(); };
            b.querySelector('#sd-cp-send')?.addEventListener('click', e => { startBtnCd(e.target); toast(curLang() === 'zh' ? '验证码已发至主邮箱（演示 123456）' : 'Verification code sent (demo: 123456)'); });
            const cp = b.querySelector('#sd-cp'), ce = b.querySelector('#sd-ce');
            if (cp && ce) ce.onclick = () => { const sh = cp.type === 'password'; cp.type = sh ? 'text' : 'password'; ce.textContent = sh ? T('hide') : T('show'); };
            const np = b.querySelector('#sd-np'), ne = b.querySelector('#sd-ne');
            ne.onclick = () => { const sh = np.type === 'password'; np.type = sh ? 'text' : 'password'; ne.textContent = sh ? T('hide') : T('show'); };
            np.oninput = () => {
              b.querySelector('#sd-rl').classList.toggle('is-ok', np.value.length >= 8 && np.value.length <= 64 && np.value === np.value.trim());
              b.querySelector('#sd-rm').classList.toggle('is-ok', /[A-Za-z]/.test(np.value) && /\d/.test(np.value));
            };
          };
          renderChg();
          ok.textContent = T('btn_save_pwd');
          ok.onclick = () => {
            const npVal = b.querySelector('#sd-np').value;
            if (!useOtp) {
              const cpVal = b.querySelector('#sd-cp').value;
              if (!cpVal) { b.querySelector('#sd-err span').textContent = T('err_pwd'); b.querySelector('#sd-err').classList.add('is-show'); return; }
              if (cpVal === npVal) { b.querySelector('#sd-err span').textContent = T('err_same_pwd'); b.querySelector('#sd-err').classList.add('is-show'); return; }
            } else if (!/^\d{6}$/.test(b.querySelector('#sd-cp-otp').value.replace(/\D/g, ''))) {
              b.querySelector('#sd-err span').textContent = T('err_code6'); b.querySelector('#sd-err').classList.add('is-show'); return;
            }
            if (!isValidPwd(npVal)) { b.querySelector('#sd-err span').textContent = T('err_newpwd'); b.querySelector('#sd-err').classList.add('is-show'); return; }
            root._close();
            toast(curLang() === 'zh' ? '密码已修改，其他设备（含服务商工作台）已退出并发送安全邮件' : 'Password updated — other devices signed out');
          };
        }
      }

      root.querySelector('#b02-sd-scrim').hidden = false;
      root.querySelector('#b02-sd-box').hidden = false;
    }

    function renderRows() {
      const supTagHtml = st.isSupplier
        ? (window.DV && DV.ui ? DV.ui.tag({ text: T('sup_badge'), cls: 'tag--upd' }) : `<span class="tag--upd">${esc(T('sup_badge'))}</span>`)
        : '';
      const emValHtml = st.email
        ? `<span class="num">${esc(maskEmail(st.email))}</span>
           <span class="st ${st.emailStatus === 'verified' ? 'st--ok' : 'st--warn'}">${ic(st.emailStatus === 'verified' ? 'okfill' : 'alert')}<span>${esc(T(st.emailStatus === 'verified' ? 'st_verified' : 'st_unverified'))}</span></span>
           ${supTagHtml}`
        : `<span class="sub">${esc(T('st_unbound'))}</span>`;
      const emHasAct = st.emailStatus === 'unverified' || !st.email;
      const emBtnHtml = emHasAct
        ? `<button type="button" class="btn btn--s btn--line field-act sec-btn" data-sa="${st.emailStatus === 'unverified' ? 'verify-email' : 'bind-email'}">${esc(T(st.emailStatus === 'unverified' ? 'btn_verify' : 'btn_bind'))}</button>`
        : '';

      container.innerHTML = `<div class="sec-head"><h2 id="h-security">${esc(T('sec_h2'))}</h2></div>
        <div class="fields b02-sec-root" id="b02-sec-root">
          <div class="field${emHasAct ? ' has-act' : ''}">
            <span class="field-name">${esc(T('sec_email'))}</span>
            <span class="field-val sec-val-inline">${emValHtml}</span>
            ${emBtnHtml}
          </div>
          <div class="field">
            <span class="field-name">${esc(T('sec_phone'))}</span>
            <span class="field-val sec-val-inline">${st.phone ? `<span class="num">${esc(st.phone)}</span><span class="st st--ok">${ic('okfill')}<span>${esc(T('st_verified'))}</span></span>` : `<span class="sub">${esc(T('st_unbound'))}</span>`}</span>
          </div>
          <div class="field has-act">
            <span class="field-name">${esc(T('sec_pwd'))}</span>
            <span class="field-val${st.hasPwd ? '' : ' sub'}">${esc(T(st.hasPwd ? 'st_set' : 'st_nopwd'))}</span>
            <button type="button" class="btn btn--s btn--line field-act sec-btn" data-sa="pwd">${esc(T(st.hasPwd ? 'btn_edit' : 'btn_set'))}</button>
          </div>
          <div class="field">
            <span class="field-name sec-brand-name">${GOOGLE_SVG}<span>Google</span></span>
            <span class="field-val sec-val-inline">${st.googleLinked ? `<span class="num">${esc(maskEmail(st.googleMail))}</span><span class="st st--ok">${ic('okfill')}<span>${esc(T('st_linked'))}</span></span>` : `<span class="sub">${esc(T('st_unlinked'))}</span>`}</span>
          </div>
          <div class="field">
            <span class="field-name sec-brand-name">${FB_SVG}<span>Facebook</span></span>
            <span class="field-val sec-val-inline">${st.fbLinked ? `<span class="num">${esc(maskEmail(st.fbMail))}</span><span class="st st--ok">${ic('okfill')}<span>${esc(T('st_linked'))}</span></span>` : `<span class="sub">${esc(T('st_unlinked'))}</span>`}</span>
          </div>
        </div>
        <p class="b02-sec-foot">${esc(T('sec_foot_prefix'))}<button type="button" class="b02-sec-foot-btn" id="b02-sec-support">${esc(T('sec_foot_cta'))}</button></p>`;

      container.querySelectorAll('[data-sa]').forEach(btn => btn.onclick = () => openSubDialog(btn.dataset.sa));
      container.querySelector('#b02-sec-support')?.addEventListener('click', () => {
        if (window.DV && DV.openSupportModal) DV.openSupportModal({ subject: T('sec_h2') });
      });
    }

    renderRows();
    if (opts.openDlg) openSubDialog(opts.openDlg);
    return { openSubDialog, renderRows };
  }

  // ───────── 全站原地免跳页登录链接自动接管 ─────────
  const isAuthPage = () => (location.pathname.split('/').pop() || '').toLowerCase() === 'auth.html';
  document.addEventListener('click', e => {
    if (isAuthPage()) return;
    const a = e.target.closest('a[href*="auth.html"]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (href.includes('#sec')) {
      e.preventDefault();
      location.href = 'you.html#h-security';
      return;
    }
    if (href.includes('#supplier') || a.closest('#dv-flow-host') || a.closest('.hub')) return;
    e.preventDefault();
    const sceneMatch = href.match(/scene=(rfq|book|newtrip|share|order)/);
    open({
      mode: sceneMatch ? 'guest' : 'normal',
      scene: sceneMatch ? sceneMatch[1] : 'book',
      opener: a,
      onSuccess: () => {
        if (location.hash.includes('demo=login') || location.hash.includes('demo=signedout') || location.hash.includes('demo=guest')) {
          location.hash = '';
          location.reload();
        }
      }
    });
  }, true);

  window.DVAuth = { open, close: closeModal, mountSecuritySection, maskEmail, maskPhone, DIALS };
})();
