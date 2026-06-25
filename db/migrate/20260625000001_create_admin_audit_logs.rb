class CreateAdminAuditLogs < ActiveRecord::Migration[8.0]
  def change
    create_table :admin_audit_logs do |t|
      # admin_id 는 FK 를 걸지 않는다 (감사 대상 관리자가 삭제돼도 로그는 보존돼야 함).
      t.bigint :admin_id, null: false
      t.string :action, null: false
      t.string :target_type
      t.bigint :target_id
      t.text :details
      t.string :ip_address
      # 감사 로그는 불변(append-only)이므로 created_at 만 둔다.
      t.datetime :created_at, null: false
    end

    add_index :admin_audit_logs, :admin_id
    add_index :admin_audit_logs, [:target_type, :target_id]
    add_index :admin_audit_logs, :created_at
  end
end
