
import { StyleSheet } from "react-native";

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#15202B", 
  },
  searchInput: {
    backgroundColor: "#253341",
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 10,
    color: "#fff",
    fontSize: 16,
    marginBottom: 10,
  },
  searchButton: {
    backgroundColor: "#1DA1F2",
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: "center",
    marginBottom: 15,
  },
  searchButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  loader: {
    marginVertical: 20,
  },
  noResultText: {
    color: "#E0245E",
    fontSize: 16,
    textAlign: "center",
  },
  resultsContainer: {
    paddingVertical: 10,
  },
  userItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: "#253341",
  },
  userName: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  userHandle: {
    color: "#8899A6",
    fontSize: 14,
  },
});
