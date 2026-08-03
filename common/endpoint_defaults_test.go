package common

import (
	"testing"

	"github.com/QuantumNous/new-api/constant"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestParseEndpointDocsRejectsUnknownEndpointTypesAndSensitiveExamples(t *testing.T) {
	docs := ParseEndpointDocs(`{
		"openai-video": {
			"path": "/v1/videos",
			"method": "POST",
			"example": {"model": "public-video-model"}
		},
		"internal-provider-debug": {
			"path": "/v1/internal/debug",
			"method": "POST",
			"example": {"api_key": "must-not-leak", "upstream_url": "https://private.example"}
		}
	}`)

	require.Contains(t, docs, string(constant.EndpointTypeOpenAIVideo))
	assert.NotContains(t, docs, "internal-provider-debug")
	encoded, err := Marshal(docs)
	require.NoError(t, err)
	assert.NotContains(t, string(encoded), "must-not-leak")
	assert.NotContains(t, string(encoded), "private.example")
}

func TestOpenAIVideoDefaultEndpoint(t *testing.T) {
	endpoint, ok := GetDefaultEndpointInfo(constant.EndpointTypeOpenAIVideo)
	require.True(t, ok)
	assert.Equal(t, "/v1/videos", endpoint.Path)
	assert.Equal(t, "POST", endpoint.Method)
}
