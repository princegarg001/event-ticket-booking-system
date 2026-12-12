import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { MaxUtf8Bytes } from '../../../shared/interface/max-utf8-bytes';
import { Trim } from '../../../shared/interface/transforms';

export class RegisterDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @Trim()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  /** bcrypt only uses the first 72 bytes, so longer input would silently be truncated. */
  @IsString()
  @MinLength(8)
  @MaxUtf8Bytes(72)
  password!: string;
}
