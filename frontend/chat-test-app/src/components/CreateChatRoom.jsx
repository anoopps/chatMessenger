import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../utils/api";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const CreateChatRoom = ({ token, refreshChatrooms }) => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [isGroup, setIsGroup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [memberIds, setMemberIds] = useState([]);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      setLoadingUsers(true);
      try {
        const response = await apiFetch(
          `${API_BASE_URL}/user/all`,
          "GET",
          token,
          "fetch users"
        );
        if (response.data) {
          setUsers(response.data);
        }
      } catch (err) {
        console.error("Failed to fetch users:", err);
      } finally {
        setLoadingUsers(false);
      }
    };
    fetchUsers();
  }, [token]);
  const [validationError, setValidationError] = useState("");

  const handleNameChange = (e) => {
    setName(e.target.value);
    setValidationError("");
  };

  const handleIsGroupChange = (e) => {
    setIsGroup(e.target.value === "true");
  };

  const handleMemberIdsChange = (e) => {
    const options = e.target.options;
    const selectedIds = [];
    for (let i = 0; i < options.length; i++) {
      if (options[i].selected) {
        selectedIds.push(parseInt(options[i].value, 10));
      }
    }
    setMemberIds(selectedIds);
  };

  const validate = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setValidationError("Chat room name is required.");
      return false;
    }
    if (trimmedName.length < 3) {
      setValidationError("Chat room name must be at least 3 characters.");
      return false;
    }
    if (trimmedName.length > 100) {
      setValidationError("Chat room name cannot exceed 100 characters.");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!validate()) {
      return;
    }

    setLoading(true);

    try {
      const trimmedName = name.trim();
      const response = await apiFetch(
        `${API_BASE_URL}/chatrooms`,
        "POST",
        token,
        "create chatroom",
        {
          name: trimmedName,
          isGroup: isGroup,
          memberId: memberIds,
        }
      );
      // Successfully created
      setSuccess(true);
      setName("");
      setIsGroup(false);
      setMemberIds([]);
      if (refreshChatrooms) {
        refreshChatrooms();
      }
    } catch (err) {
      console.error("Create Chat Room Error:", err);
      setError(err.message || "Failed to create chat room. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate(-1);
  };

  return (
    <div className="container mt-4">
      <div className="col-md-6">
        <h2>Create New Chat Room</h2>

        {success && (
          <div className="alert alert-success" role="alert">
            ✓ Chat room created successfully.
          </div>
        )}

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="chatroomName" className="form-label">
              Chat Room Name
            </label>
            <input
              type="text"
              className="form-control"
              id="chatroomName"
              placeholder="Enter chat room name"
              value={name}
              onChange={handleNameChange}
              disabled={loading}
              required
            />
            {validationError && (
              <div className="text-danger mt-1 small">
                {validationError}
              </div>
            )}
          </div>

          <div className="mb-3">
            <label className="form-label d-block">Is Group</label>
            <div className="form-check form-check-inline">
              <input
                className="form-check-input"
                type="radio"
                name="isGroup"
                id="isGroupYes"
                value="true"
                checked={isGroup === true}
                onChange={handleIsGroupChange}
                disabled={loading}
              />
              <label className="form-check-label" htmlFor="isGroupYes">
                Yes
              </label>
            </div>
            <div className="form-check form-check-inline">
              <input
                className="form-check-input"
                type="radio"
                name="isGroup"
                id="isGroupNo"
                value="false"
                checked={isGroup === false}
                onChange={handleIsGroupChange}
                disabled={loading}
              />
              <label className="form-check-label" htmlFor="isGroupNo">
                No
              </label>
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="memberIds" className="form-label">
              Select Members (Hold Ctrl/Cmd to select multiple)
            </label>
            {loadingUsers ? (
              <div className="text-muted small">Loading users...</div>
            ) : (
              <select
                multiple
                className="form-select"
                id="memberIds"
                value={memberIds}
                onChange={handleMemberIdsChange}
                disabled={loading}
                size={5}
              >
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="d-flex gap-2 mt-4">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCancel}
              disabled={loading}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateChatRoom;
