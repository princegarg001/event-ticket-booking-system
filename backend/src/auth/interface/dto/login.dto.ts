import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../../shared/interface/transforms';

export class LoginDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(254)
  email!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  password!: string;
}
