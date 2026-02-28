import { AuthService } from './auth.service';
export declare class AuthController {
    private authService;
    constructor(authService: AuthService);
    signIn(signInDto: {
        email: string;
        password: string;
    }): Promise<{
        access_token: string;
    }>;
}
