class CreateReports < ActiveRecord::Migration[8.0]
  def change
    create_table :reports do |t|
      t.bigint :reporter_id, null: false
      t.string :reportable_type, null: false
      t.bigint :reportable_id, null: false
      t.string :reason, null: false
      t.text :details
      t.integer :status, default: 0, null: false

      t.timestamps
    end

    add_index :reports, :reporter_id
    add_index :reports, [:reportable_type, :reportable_id]
    add_index :reports, :status
    # 같은 사용자가 같은 대상을 중복 신고하지 못하도록
    add_index :reports, [:reporter_id, :reportable_type, :reportable_id],
              unique: true, name: "index_reports_unique_per_reporter"
  end
end
