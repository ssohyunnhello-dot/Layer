import { createConsumer } from "@rails/actioncable"

// /cable 경로로 ActionCable 연결
export default createConsumer("/cable")
