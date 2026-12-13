package bd.dokan_ghor;

import org.springframework.http.MediaType;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
class LoginPage {
    @GetMapping(value="/login",produces=MediaType.TEXT_HTML_VALUE)
    String login(CsrfToken csrf, @RequestParam(required=false) String error) {
        return """
            <!doctype html><html lang="en"><head>
            <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
            <title>Log in · Dokan_Ghor</title>
            <style>
            *{box-sizing:border-box}body{margin:0;color:#14231c;font:15px/1.5 "Segoe UI",system-ui,sans-serif;
            background:radial-gradient(circle at 77% 45%,#467d57,transparent 38%),linear-gradient(110deg,#09261d,#164931);min-height:100vh;display:grid;place-items:center;padding:18px}
            main{background:white;border:1px solid #dce3db;box-shadow:0 10px 50px #05172142;border-radius:22px;
            width:min(420px,100%);padding:clamp(22px,5vw,38px)}
            strong{display:flex;align-items:center;gap:10px;font-size:21px;letter-spacing:-.7px}
            svg{background:#147048;border-radius:11px;width:35px;height:35px;padding:6px}
            h1{font-size:27px;letter-spacing:-1px;margin:32px 0 4px}p{color:#526357;margin:0 0 22px}
            label{font-weight:600}input,button{width:100%;border-radius:12px;padding:12px;font:inherit;font-size:16px}
            input{border:1px solid #dce3db;background:#fafbf8;accent-color:#147048;display:block;margin:6px 0 18px;font-weight:400}
            button{border:0;background:#112f24;border-radius:30px;color:white;font-weight:600;cursor:pointer}
            button:enabled:hover{background:#9afaaf;color:#112f24}button:disabled{cursor:default;opacity:.65}
            :focus-visible{outline:3px solid #289d76;outline-offset:2px}[role=alert]{color:#a5322a}
            </style></head><body><main>
            <strong><svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 9l3-6h12l3 6M4 11v10h16V11Z" fill="white"/><path d="M9 14a3 3 0 0 0 6 0" stroke="#147048"/></svg>Dokan Ghor</strong>
            <h1>Staff login</h1><p>Sign in with your own account to open your workspace.</p>
            ERROR_NOTICE
            <form method="post" action="/login">
            <input type="hidden" name="_csrf" value="TOKEN_VALUE">
            <label>Username<input name="username" required autocomplete="username" autocapitalize="none"></label>
            <label>Password<input type="password" name="password" required autocomplete="current-password"></label>
            <label style="display:flex;gap:8px;align-items:center;margin-bottom:18px;font-weight:400"><input style="margin:0;width:auto" type="checkbox" onchange="this.form.elements.password.type=this.checked?'text':'password'">Show password</label><button>Log in</button></form><a href="/store" style="display:block;text-align:center;color:#075e55;margin-top:22px">Shopping? Visit the store</a></main></body></html>
            """.replace("TOKEN_VALUE",csrf.getToken()).replace("ERROR_NOTICE",error==null?"":"<p role='alert'>Sign-in failed. Check your credentials or contact the shop admin.</p>");
    }
}
