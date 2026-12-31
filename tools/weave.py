"""Fit the coordinate network that grows Düş's iridescent pigment fields.
Train with Python 3, NumPy and PyTorch. Only the little JSON model ships.
"""
import argparse
import json
import math
from pathlib import Path

import torch
from torch import sin, cos, nn

PI = math.pi
OUTPUT = Path(__file__).resolve().parents[1] / "src" / "dream" / "weave.json"


def etch(points):
    """An infinite training set of whorls, ripples and veins.
    Outputs are continuous pigment potentials so the renderer can engrave
    arbitrarily fine lines at their contours without a texture atlas.
    """
    x, y, a, b, c, d, e, f, g, h = points.unbind(-1)
    v = y + .051 * sin(8*x + 2*y + 2*g) + .032 * d * cos(8*y - 4*x)
    u = x + .053 * sin(v*13 + a*2 + x*4) + .047 * f * sin(y*7 - x*2)
    # Two off-centre caustics, swept towards the leading edge.
    def rings(cx, cy, ratio):
        dx, dy = (u-cx) * ratio, v-cy
        return torch.sqrt(dx*dx + dy*dy + .0007)

    r = rings(.58+.17*c, .28+.18*h, 1.21+.35*e)
    s = rings(.65+.11*b, .71+.16*a, 1.06-.28*f)
    # Learn two tilted distance fields, colour and a curling current.
    # Let the shader read contour lines of these four potentials.
    color = sin(7*u + 5*v + 2.3*h + 2*a + 1.1*cos(11*v+1.9*d))
    stream = sin(11*x-8*y + 1.6*f + 1.4*sin(7*y+1.8*g) + .64*sin(7*x-2*e))
    return torch.stack((
        1.60*(r-.47)+.10*sin(6*x+1.7*b),
        .85*color+.12*sin(v*18+2.8*b),
        1.62*(s-.48)+.15*cos(9*x+1.3*e),
        .84*stream+.15*cos(4*x+7*y-2*d),
    ), -1).clamp(-1, 1)


def inputs(batch, device):
    # tanh is also used to map the drawing's descriptors into this space.
    code = torch.tanh(torch.randn(batch, 8, device=device)*1.4)
    xy = torch.rand(batch, 2, device=device)
    return torch.cat((xy, code), 1)


class Loom(nn.Module):
    def __init__(self):
        super().__init__()
        widths = [10,32,32,32,4]
        self.layers=nn.ModuleList([nn.Linear(a,b) for a,b in zip(widths,widths[1:])])
        with torch.no_grad():
            self.layers[0].weight[:, :2].uniform_(-10,10)
            self.layers[0].weight[:, 2:].uniform_(-.45,.45)
            self.layers[0].bias.uniform_(-PI,PI)
            for layer in self.layers[1:-1]:
                layer.weight.uniform_(-.45,.45)

    def forward(self, x):
        for layer in self.layers[:-1]:
            x=sin(layer(x))
        return self.layers[-1](x)


def train(iterations):
    torch.manual_seed(469)
    device='cuda' if torch.cuda.is_available() else 'cpu'
    torch.set_float32_matmul_precision("high")
    net=Loom().to(device)
    optim=torch.optim.Adam(net.parameters(), lr=.004, fused=device=='cuda')
    schedule=torch.optim.lr_scheduler.CosineAnnealingLR(optim, iterations, eta_min=.00025)
    valid=inputs(16384,device)
    expected=etch(valid)
    print(device, 'held-out MSE (constant baseline)', (expected-expected.mean(0)).square().mean().item(),flush=True)
    for i in range(iterations):
        points=inputs(4096,device)
        target=etch(points)
        optim.zero_grad(set_to_none=True)
        loss=(net(points)-target).square().mean()
        loss.backward()
        optim.step()
        schedule.step()
        if i%1500==0 or i+1==iterations:
            with torch.no_grad():
                print(i+1,(net(valid)-expected).square().mean(0).tolist(),flush=True)
    def values(t):
        return [round(o,6) for o in t.detach().flatten().tolist()]
    layers=[dict(w=values(layer.weight),b=values(layer.bias)) for layer in net.layers]
    # Probe the frozen numbers at a non-training coordinate for the JS test.
    net=net.cpu()
    probe=[.54,.65,.9,-.25,.6,.74,-.9,.52,.41,-.1]
    report={'layers':layers, 'input':probe, 'expected':values(net(torch.tensor(probe)))}
    OUTPUT.write_text(json.dumps(report,separators=(',',':'))+'\n',encoding='utf8')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--iterations',type=int,default=15000)
    train(parser.parse_args().iterations)
