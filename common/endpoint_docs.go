package common

import (
	"encoding/json"
	"strings"

	"github.com/QuantumNous/new-api/constant"
)

var allowedPublicEndpointTypes = map[string]struct{}{
	string(constant.EndpointTypeOpenAI):                {},
	string(constant.EndpointTypeOpenAIResponse):        {},
	string(constant.EndpointTypeOpenAIResponseCompact): {},
	string(constant.EndpointTypeAnthropic):             {},
	string(constant.EndpointTypeGemini):                {},
	string(constant.EndpointTypeJinaRerank):            {},
	string(constant.EndpointTypeImageGeneration):       {},
	string(constant.EndpointTypeEmbeddings):            {},
	string(constant.EndpointTypeOpenAIVideo):           {},
}

var allowedEndpointMethods = map[string]struct{}{
	"DELETE": {}, "GET": {}, "PATCH": {}, "POST": {}, "PUT": {},
}

var allowedParameterTypes = map[string]struct{}{
	"array": {}, "boolean": {}, "integer": {}, "number": {}, "object": {}, "string": {},
}

func validPublicEndpointPath(path string) bool {
	return strings.HasPrefix(path, "/") &&
		!strings.HasPrefix(path, "//") &&
		!strings.ContainsAny(path, "\r\n")
}

// ParseEndpointDocs accepts both legacy endpoint values and extended endpoint
// objects. Invalid entries are ignored so malformed admin metadata cannot leak
// private provider details through the public pricing response.
func ParseEndpointDocs(value string) map[string]EndpointDoc {
	var raw map[string]json.RawMessage
	if strings.TrimSpace(value) == "" || Unmarshal([]byte(value), &raw) != nil {
		return nil
	}

	docs := make(map[string]EndpointDoc)
	for endpointType, encoded := range raw {
		endpointType = strings.TrimSpace(endpointType)
		if _, allowed := allowedPublicEndpointTypes[endpointType]; !allowed {
			continue
		}
		if endpointType == "" || strings.ContainsAny(endpointType, "\r\n") || len(endpointType) > 64 {
			continue
		}
		var legacyPath string
		if Unmarshal(encoded, &legacyPath) == nil {
			if validPublicEndpointPath(legacyPath) {
				docs[endpointType] = EndpointDoc{Path: legacyPath, Method: "POST"}
			}
			continue
		}

		var doc EndpointDoc
		if Unmarshal(encoded, &doc) != nil || !validPublicEndpointPath(doc.Path) {
			continue
		}
		doc.Method = strings.ToUpper(strings.TrimSpace(doc.Method))
		if doc.Method == "" {
			doc.Method = "POST"
		}
		if _, ok := allowedEndpointMethods[doc.Method]; !ok {
			continue
		}
		if doc.ContentType != "" && doc.ContentType != "application/json" && doc.ContentType != "multipart/form-data" {
			doc.ContentType = ""
		}

		parameters := make([]EndpointParameter, 0, len(doc.Parameters))
		seenParameters := make(map[string]struct{})
		for _, parameter := range doc.Parameters {
			parameter.Name = strings.TrimSpace(parameter.Name)
			parameter.Type = strings.ToLower(strings.TrimSpace(parameter.Type))
			if parameter.Name == "" || strings.ContainsAny(parameter.Name, "\r\n") || len(parameter.Name) > 128 {
				continue
			}
			if len(parameter.Description) > 2000 {
				parameter.Description = parameter.Description[:2000]
			}
			if len(parameter.Enum) > 100 {
				parameter.Enum = parameter.Enum[:100]
			}
			if parameter.Type == "enum" {
				parameter.Type = "string"
			}
			if parameter.Type != "" {
				if _, ok := allowedParameterTypes[parameter.Type]; !ok {
					continue
				}
			}
			if parameter.Minimum != nil && parameter.Maximum != nil && *parameter.Minimum > *parameter.Maximum {
				parameter.Minimum = nil
				parameter.Maximum = nil
			}
			if _, exists := seenParameters[parameter.Name]; exists {
				continue
			}
			seenParameters[parameter.Name] = struct{}{}
			parameters = append(parameters, parameter)
		}
		doc.Parameters = parameters

		constraints := make([]EndpointConstraint, 0, len(doc.Constraints))
		for _, constraint := range doc.Constraints {
			constraint.Parameter = strings.TrimSpace(constraint.Parameter)
			constraint.Description = strings.TrimSpace(constraint.Description)
			if len(constraint.Description) > 2000 {
				constraint.Description = constraint.Description[:2000]
			}
			if constraint.Description != "" {
				constraints = append(constraints, constraint)
			}
		}
		doc.Constraints = constraints
		docs[endpointType] = doc
	}
	if len(docs) == 0 {
		return nil
	}
	return docs
}
