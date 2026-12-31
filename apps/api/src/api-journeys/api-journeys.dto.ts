import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'] as const;
const INTERVALS = [60, 180, 300, 600, 900, 1800, 3600] as const;
const ASSERTION_TYPES = ['STATUS', 'JSON_PATH', 'RESPONSE_TIME'] as const;
const OPERATORS = [
  'EQUALS',
  'NOT_EQUALS',
  'EXISTS',
  'GT',
  'GTE',
  'LT',
  'LTE',
  'CONTAINS',
] as const;

export class JourneyAssertionDto {
  @IsIn(ASSERTION_TYPES)
  type!: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  path?: string;

  @IsIn(OPERATORS)
  operator!: string;

  @IsOptional()
  value?: unknown;
}

export class JourneyExtractDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  name!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(250)
  path!: string;
}

export class JourneyStepDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @IsIn(METHODS)
  method!: string;

  @IsString()
  @IsUrl({ require_tld: false })
  @MaxLength(2000)
  url!: string;

  @IsOptional()
  @IsObject()
  headers?: Record<string, string>;

  @IsOptional()
  body?: unknown;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => JourneyExtractDto)
  extracts?: JourneyExtractDto[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => JourneyAssertionDto)
  assertions!: JourneyAssertionDto[];
}

export class CreateApiJourneyDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsIn(INTERVALS)
  intervalSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(1000)
  @Max(30000)
  timeoutMs?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => JourneyStepDto)
  steps!: JourneyStepDto[];
}

export class UpdateApiJourneyDto extends CreateApiJourneyDto {
  @IsOptional()
  declare name: string;

  @IsOptional()
  declare steps: JourneyStepDto[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpsertJourneySecretDto {
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  name!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(10000)
  value!: string;
}

export class DeploymentEventDto {
  @IsString()
  @MinLength(7)
  @MaxLength(64)
  commitSha!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  branch?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  repository?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  actor?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  environment?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  provider?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  externalId?: string;
}
