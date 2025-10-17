import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddAiPromptTemplateToTradingStrategy1760647362362 implements MigrationInterface {
  name = 'AddAiPromptTemplateToTradingStrategy1760647362362';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'trading_strategies',
      new TableColumn({
        name: 'aiPromptTemplate',
        type: 'text',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('trading_strategies', 'aiPromptTemplate');
  }
}
