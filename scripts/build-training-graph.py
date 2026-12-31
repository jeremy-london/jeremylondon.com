"""Regenerate the local full-batch update with Python and onnx 1.20+."""

from pathlib import Path
from onnx import TensorProto, helper as h, checker, save

# Every scalar bias is represented by the last input column of ones, except
# the output bias, whose gradient is simply the sum over all rows.
nodes = []


def op(operation, result, *inputs):
    nodes.append(h.make_node(operation, inputs, [result]))


def tensor(name, *shape):
    return h.make_tensor_value_info(name, TensorProto.FLOAT, shape)


op("MatMul", "pre", "x", "hidden")
op("Tanh", "h", "pre")
op("MatMul", "weighted", "h", "output")
op("Add", "logits", "weighted", "bias")
op("Sigmoid", "p", "logits")
# Binary cross-entropy and sigmoid simplify to p-y at the logit.
op("Sub", "error", "p", "y")
op("Mul", "delta", "error", "ratePerSample")
op("Transpose", "ht", "h")
op("MatMul", "dw", "ht", "delta")
op("ReduceSum", "db", "delta")
op("Transpose", "wt", "output")
op("MatMul", "dh", "delta", "wt")
op("Mul", "h2", "h", "h")
op("Sub", "slope", "one", "h2")
op("Mul", "dz", "dh", "slope")
op("Transpose", "xt", "x")
op("MatMul", "du", "xt", "dz")
op("Sub", "nextHidden", "hidden", "du")
op("Sub", "nextOutput", "output", "dw")
op("Sub", "nextBias", "bias", "db")
graph = h.make_graph(
    nodes, "Train one epoch",
    [tensor("x", "n", 5), tensor("y", "n", 1), tensor("hidden", 5, 16),
     tensor("output", 16, 1), tensor("bias", 1, 1), tensor("ratePerSample", 1)],
    [tensor("nextHidden", 5, 16), tensor("nextOutput", 16, 1), tensor("nextBias", 1, 1)],
    [h.make_tensor("one", TensorProto.FLOAT, [1], [1.0])],
)
model = h.make_model(graph, ir_version=9, opset_imports=[h.make_opsetid("", 17)])
checker.check_model(model, full_check=True)
save(model, Path(__file__).resolve().parents[1] / "public/ml/train.onnx")
