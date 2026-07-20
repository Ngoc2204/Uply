import {
  IsBoolean,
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

const INTERVALS = [60, 180, 300, 600, 900, 1800, 3600] as const;

export class CreateMonitorDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @IsString()
  @IsUrl({ require_tld: false })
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
  @IsUrl({ require_tld: false })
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
  status?: string;

  @IsOptional()
  @IsString()
  clientId?: string;
}
