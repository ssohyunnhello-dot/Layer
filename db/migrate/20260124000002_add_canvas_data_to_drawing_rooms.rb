class AddCanvasDataToDrawingRooms < ActiveRecord::Migration[8.0]
  def change
    add_column :drawing_rooms, :canvas_data, :binary
    add_column :drawing_rooms, :canvas_layers_json, :text
    add_column :drawing_rooms, :last_saved_at, :datetime
  end
end
