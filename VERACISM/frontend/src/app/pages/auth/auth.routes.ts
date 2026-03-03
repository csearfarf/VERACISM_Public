import { Routes } from '@angular/router';
import { Access } from './access';
import { Login } from './login';
import { Signup } from './signup';
import { Error } from './error';
import { AuthCallbackComponent } from './callback';
import { AuthDebugComponent } from './auth-debug.component';
import { LogoutComponent } from './logout';

export default [
    { path: 'login', component: Login },
    { path: 'signup', component: Signup },
    { path: 'callback', component: AuthCallbackComponent },
    { path: 'debug', component: AuthDebugComponent },  // Debug page to check token
    { path: 'logout', component: LogoutComponent },  // Logout and clear session
    { path: 'access', component: Access },
    { path: 'error', component: Error }
] as Routes;
