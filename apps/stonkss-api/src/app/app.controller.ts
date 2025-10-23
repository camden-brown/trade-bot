import { Controller, Get, Redirect } from '@nestjs/common';

import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getData() {
    return this.appService.getData();
  }

  @Get('graphql')
  @Redirect('/sandbox.html', 302)
  redirectToSandbox() {
    return;
  }
}
