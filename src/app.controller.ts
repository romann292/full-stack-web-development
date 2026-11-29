import { Controller, Get } from '@nestjs/common';

// Served under the global 'api' prefix: GET /api and GET /api/health.
// Return plain objects (not HTML strings): the global ResponseTransformInterceptor
// wraps every response as { success, data, requestId }.
@Controller()
export class AppController {
  @Get()
  getApplicationInfo() {
    return {
      name: 'FixFlow API',
      status: 'running',
      documentation: 'Use the /api routes listed in the README.',
      health: '/api/health',
    };
  }

  @Get('health')
  getHealth() {
    return {
      status: 'ok',
    };
  }
}
