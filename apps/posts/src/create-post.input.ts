import { Field, ID, InputType } from '@nestjs/graphql';
import { IsNotEmpty, MaxLength } from 'class-validator';

@InputType()
export class CreatePostInput {
  @Field(() => ID)
  @IsNotEmpty()
  authorId: string;

  @Field()
  @IsNotEmpty()
  @MaxLength(120)
  title: string;

  @Field()
  @IsNotEmpty()
  body: string;
}
