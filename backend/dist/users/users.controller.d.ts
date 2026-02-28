import { UsersService } from './users.service';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    create(userData: {
        name: string;
        email: string;
        password: string;
    }): Promise<{
        name: string;
        id: number;
        email: string;
        passwordHash: string;
        createdAt: Date;
    }>;
}
