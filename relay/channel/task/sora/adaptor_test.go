package sora

import (
	"testing"

	"github.com/QuantumNous/new-api/model"
)

func TestParseTaskResultStatusMapping(t *testing.T) {
	tests := []struct {
		name       string
		body       string
		wantStatus string
		wantReason string
	}{
		{name: "unknown is non-terminal queued", body: `{"status":"unknown"}`, wantStatus: model.TaskStatusQueued},
		{name: "uppercase unknown is normalized", body: `{"status":"UNKNOWN"}`, wantStatus: model.TaskStatusQueued},
		{name: "queued", body: `{"status":"queued"}`, wantStatus: model.TaskStatusQueued},
		{name: "processing", body: `{"status":"processing"}`, wantStatus: model.TaskStatusInProgress},
		{name: "in progress", body: `{"status":"in_progress"}`, wantStatus: model.TaskStatusInProgress},
		{name: "completed", body: `{"status":"completed"}`, wantStatus: model.TaskStatusSuccess},
		{name: "failed preserves reason", body: `{"status":"failed","error":{"message":"upstream rejected task"}}`, wantStatus: model.TaskStatusFailure, wantReason: "upstream rejected task"},
		{name: "missing status remains unrecognized", body: `{}`},
		{name: "garbage status remains unrecognized", body: `{"status":"unexpected"}`},
	}

	adaptor := &TaskAdaptor{}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := adaptor.ParseTaskResult([]byte(tt.body))
			if err != nil {
				t.Fatalf("ParseTaskResult() error = %v", err)
			}
			if got.Status != tt.wantStatus {
				t.Fatalf("Status = %q, want %q", got.Status, tt.wantStatus)
			}
			if got.Reason != tt.wantReason {
				t.Fatalf("Reason = %q, want %q", got.Reason, tt.wantReason)
			}
		})
	}
}
