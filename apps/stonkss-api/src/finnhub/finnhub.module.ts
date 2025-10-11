import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { FinnhubApiService } from './finnhub-api.service';

@Module({
  imports: [HttpModule],
  providers: [FinnhubApiService],
  exports: [FinnhubApiService],
})
export class FinnhubModule {}
