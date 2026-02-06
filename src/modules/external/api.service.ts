import axios from "axios";
import { retry } from "../../utils/retry.js";

export async function fetchExternalData() {
  return retry(() =>
    axios.get("https://jsonplaceholder.typicode.com/posts", {
      timeout: 3000
    })
  );
}
