import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type { MonitorStatus } from '@uply/database';

// Matches what the worker can request: an absolute http(s) URL.
const URL_OPTIONS = {
  protocols: ['http', 'https'],
  require_protocol: true,
  require_tld: false,
};
const INTERVALS = [60, 180, 300, 600, 900, 1800, 3600] as const;

export class CreateMonitorDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @IsString()
  @IsUrl(URL_OPTIONS)
  @MaxLength(2000)
  url!: string;

  @IsOptional()
  @IsIn(['GET', 'HEAD'])
  method?: string;

  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(599)
  expectedStatusCode?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  expectedKeyword?: string;

  @IsOptional()
  @IsIn(INTERVALS)
  intervalSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(1000)
  @Max(30000)
  timeoutMs?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  failureThreshold?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  recoveryThreshold?: number;
}

export class UpdateMonitorDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @IsUrl(URL_OPTIONS)
  @MaxLength(2000)
  url?: string;

  @IsOptional()
  @IsIn(['GET', 'HEAD'])
  method?: string;

  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(599)
  expectedStatusCode?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  expectedKeyword?: string;

  @IsOptional()
  @IsIn(INTERVALS)
  intervalSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(1000)
  @Max(30000)
  timeoutMs?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  failureThreshold?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  recoveryThreshold?: number;
}

export class ListMonitorsQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsIn(['PENDING', 'UP', 'UNSTABLE', 'DOWN', 'PAUSED'])
  status?: MonitorStatus;

  @IsOptional()
  @IsString()
  clientId?: string;
}
