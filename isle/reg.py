from kit import *
MODELS={}
def model(name,seed=1,**meta):
    """registers a model. far: how far away it can still be seen in its simplest form (metres); soft: how easily it flies away when a car hits it (0 never)"""
    def f(fn):MODELS[name]=(fn,seed,meta);return fn
    return f
