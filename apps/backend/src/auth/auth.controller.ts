import { Body, Controller, Get, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ConfigService } from '@nestjs/config';
import { Response, Request } from 'express';
import { SessionGuard } from '../common/guards/session.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserSession } from '@repo-manager/shared';
import { AuditService } from '../audit/audit.service';
import { extractClientIp } from '../common/utils/ip.util';
import { randomBytes } from 'crypto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  @Post('login-account')
  async loginAccount(@Body('username') username: string, @Req() req: Request, @Res() res: Response) {
    if (!username || typeof username !== 'string') {
      return res.status(400).json({ success: false, message: 'Username is required' });
    }

    try {
      const userSession = await this.authService.loginByUsername(username);
      (req as any).session.user = userSession;

      this.auditService.log({
        actor: userSession.username,
        action: 'ACCOUNT_LOGIN',
        repository: 'SYSTEM',
        ipAddress: extractClientIp(req),
      }).catch(() => undefined);

      return res.json({
        success: true,
        data: {
          username: userSession.username,
          avatarUrl: userSession.avatarUrl,
          name: userSession.name,
        },
      });
    } catch (err: any) {
      return res.status(401).json({ success: false, message: err.message || 'Authentication failed' });
    }
  }

  @Get('github')

  loginWithGitHub(@Req() req: Request, @Res() res: Response) {
    const state = randomBytes(32).toString('hex');
    (req as any).session.oauthState = state;

    const url = this.authService.getGitHubAuthUrl(state);
    return res.redirect(url);
  }

  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const frontendUrl = this.config.get<string>('FRONTEND_URL') || 'http://localhost:5173';

    const session = (req as any).session;
    if (!code || !state || state !== session?.oauthState) {
      return res.redirect(`${frontendUrl}/login?error=no_code`);
    }

    delete session.oauthState;

    try {
      const userSession = await this.authService.handleCallback(code);

      // Store user session in cookie
      (req as any).session.user = userSession;

      await this.auditService.log({
        actor: userSession.username,
        action: 'USER_LOGIN',
        repository: 'SYSTEM',
        ipAddress: extractClientIp(req),
      });

      return res.redirect(`${frontendUrl}/dashboard`);
    } catch (err: any) {
      return res.redirect(`${frontendUrl}/login?error=auth_failed`);
    }
  }

  @Get('dev')
  devLogin(@Req() req: Request, @Res() res: Response) {
    const frontendUrl = this.config.get<string>('FRONTEND_URL') || 'http://localhost:5173';
    const nodeEnv = this.config.get<string>('NODE_ENV') || 'development';

    // Only allow this shortcut in development
    if (nodeEnv !== 'development') {
      return res.status(403).json({ success: false, message: 'Not allowed' });
    }

    const userSession: UserSession = {
      username: 'dev-tech-lead',
      avatarUrl: 'https://avatars.githubusercontent.com/u/9919?v=4',
      name: 'Dev Tech Lead',
      accessToken: 'dev-token',
    };

    (req as any).session.user = userSession;

    // Log dev login into audit (fire-and-forget)
    this.auditService.log({
      actor: userSession.username,
      action: 'DEV_USER_LOGIN',
      repository: 'SYSTEM',
      ipAddress: extractClientIp(req),
    }).catch(() => undefined);

    return res.redirect(`${frontendUrl}/dashboard`);
  }

  @Get('me')
  @UseGuards(SessionGuard)
  getMe(@CurrentUser() user: UserSession) {
    return {
      username: user.username,
      avatarUrl: user.avatarUrl,
      name: user.name,
    };
  }

  @Get('logout')
  logout(@Req() req: Request, @Res() res: Response) {
    const user = (req as any).session?.user;
    if (user) {
      this.auditService.log({
        actor: user.username,
        action: 'USER_LOGOUT',
        repository: 'SYSTEM',
        ipAddress: extractClientIp(req),
      });
    }

    (req as any).session = null;
    return res.json({ success: true, message: 'Logged out successfully' });
  }
}
