import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddBrokerAndCashAllocationToScanner1760646625112 implements MigrationInterface {
  name = 'AddBrokerAndCashAllocationToScanner1760646625112';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add broker integration fields
    await queryRunner.addColumn(
      'scanners',
      new TableColumn({
        name: 'brokerId',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'scanners',
      new TableColumn({
        name: 'brokerProvider',
        type: 'varchar',
        length: '50',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'scanners',
      new TableColumn({
        name: 'autoExecute',
        type: 'boolean',
        default: false,
        isNullable: false,
      }),
    );

    // Add cash allocation fields
    await queryRunner.addColumn(
      'scanners',
      new TableColumn({
        name: 'allocatedCash',
        type: 'decimal',
        precision: 15,
        scale: 2,
        default: 10000.0,
        isNullable: false,
      }),
    );

    await queryRunner.addColumn(
      'scanners',
      new TableColumn({
        name: 'positionSizingMethod',
        type: 'varchar',
        length: '20',
        default: "'EQUAL_WEIGHT'",
        isNullable: false,
      }),
    );

    await queryRunner.addColumn(
      'scanners',
      new TableColumn({
        name: 'maxPositionsCount',
        type: 'integer',
        default: 10,
        isNullable: false,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove columns in reverse order
    await queryRunner.dropColumn('scanners', 'maxPositionsCount');
    await queryRunner.dropColumn('scanners', 'positionSizingMethod');
    await queryRunner.dropColumn('scanners', 'allocatedCash');
    await queryRunner.dropColumn('scanners', 'autoExecute');
    await queryRunner.dropColumn('scanners', 'brokerProvider');
    await queryRunner.dropColumn('scanners', 'brokerId');
  }
}
