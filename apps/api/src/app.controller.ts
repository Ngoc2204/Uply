import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('health/live')
  getLiveness() {
    return {
      status: 'ok',
      service: 'uply-api',
      timestamp: new Date().toISOString(),
    };
  }
}
