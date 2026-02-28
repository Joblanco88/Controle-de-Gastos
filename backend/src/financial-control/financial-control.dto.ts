import { IsBoolean, IsNumber, IsOptional, Min, Max } from 'class-validator';

export class CreateFinancialProfileDto {
  @IsNumber()
  @Min(0)
  monthlyIncome: number;

  @IsNumber()
  @Min(0)
  fixedExpenses: number;

  @IsBoolean()
  has13thSalary: boolean;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(12)
  vacationMonth?: number;
}
