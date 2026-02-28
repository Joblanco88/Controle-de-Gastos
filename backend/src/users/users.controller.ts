import { Controller, Post, Body, Get, Param, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { Prisma } from '@prisma/client';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  async create(@Body() userData: { name: string; email: string; password: string }) {
    return this.usersService.create({
      name: userData.name,
      email: userData.email,
      passwordHash: userData.password,
    });
  }
}
