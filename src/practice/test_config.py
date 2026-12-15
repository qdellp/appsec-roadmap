from pathlib import Path
import yaml

pod = yaml.safe_load(Path("iac/deployment.yaml").read_text())["spec"]["template"]["spec"]
container = pod["containers"][0]


def test_rights():
    assert pod["automountServiceAccountToken"] is False
    assert pod["securityContext"]["runAsNonRoot"] is True
    assert container["securityContext"]["allowPrivilegeEscalation"] is False


def test_storage():
    assert container["securityContext"]["readOnlyRootFilesystem"] is True
    volumes = {item["name"] for item in pod["volumes"]}
    assert any(m["mountPath"] == "/data" and m["name"] in volumes
               and not m.get("readOnly") for m in container["volumeMounts"])
